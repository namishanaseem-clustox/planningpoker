import uuid
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List

from . import models, schemas, database

models.Base.metadata.create_all(bind=database.engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/games", response_model=schemas.GameResponse)
def create_game(game: schemas.GameCreate, db: Session = Depends(database.get_db)):
    game_id = str(uuid.uuid4())
    admin_id = str(uuid.uuid4())
    
    db_game = models.Game(
        id=game_id,
        lobby_name=game.lobby_name,
        admin_id=admin_id,
        is_revealed=False
    )
    db.add(db_game)
    
    admin_vote = models.Vote(
        game_id=game_id,
        voter_id=admin_id,
        player_name=game.admin_name,
        vote_value=None
    )
    db.add(admin_vote)
    
    db.commit()
    db.refresh(db_game)
    return db_game

@app.get("/games/{game_id}", response_model=schemas.GameResponse)
def get_game(game_id: str, db: Session = Depends(database.get_db)):
    db_game = db.query(models.Game).filter(models.Game.id == game_id).first()
    if not db_game:
        raise HTTPException(status_code=404, detail="Game not found")
    return db_game

@app.get("/games/{game_id}/state", response_model=schemas.GameResponse)
def get_game_state(game_id: str, db: Session = Depends(database.get_db)):
    db_game = db.query(models.Game).filter(models.Game.id == game_id).first()
    if not db_game:
        raise HTTPException(status_code=404, detail="Game not found")

    votes_data = []
    for vote in db_game.votes:
        val = vote.vote_value
        if not db_game.is_revealed and val is not None:
             val = "hidden"
        
        votes_data.append({
            "voter_id": vote.voter_id,
            "player_name": vote.player_name,
            "vote_value": val
        })
        
    return {
        "id": db_game.id,
        "lobby_name": db_game.lobby_name,
        "admin_id": db_game.admin_id,
        "is_revealed": db_game.is_revealed,
        "votes": votes_data
    }

@app.post("/games/{game_id}/join")
def join_game(game_id: str, join_req: schemas.JoinRequest, db: Session = Depends(database.get_db)):
    db_game = db.query(models.Game).filter(models.Game.id == game_id).first()
    if not db_game:
        raise HTTPException(status_code=404, detail="Game not found")
        
    existing_vote = db.query(models.Vote).filter(
        models.Vote.game_id == game_id,
        models.Vote.voter_id == join_req.voter_id
    ).first()
    
    if existing_vote:
        existing_vote.player_name = join_req.player_name
    else:
        new_vote = models.Vote(
            game_id=game_id,
            voter_id=join_req.voter_id,
            player_name=join_req.player_name,
            vote_value=None
        )
        db.add(new_vote)
    
    db.commit()
    return {"status": "joined"}

@app.post("/games/{game_id}/vote")
def submit_vote(game_id: str, vote_req: schemas.VoteRequest, db: Session = Depends(database.get_db)):
    db_game = db.query(models.Game).filter(models.Game.id == game_id).first()
    if not db_game:
        raise HTTPException(status_code=404, detail="Game not found")

    if db_game.is_revealed:
         raise HTTPException(status_code=400, detail="Cannot vote while revealed")

    vote = db.query(models.Vote).filter(
        models.Vote.game_id == game_id,
        models.Vote.voter_id == vote_req.voter_id
    ).first()
    
    if not vote:
        raise HTTPException(status_code=400, detail="User not joined")
        
    vote.vote_value = vote_req.vote_value
    db.commit()
    return {"status": "vote cast"}

@app.patch("/games/{game_id}/reveal")
def reveal_votes(game_id: str, body: schemas.ResetRequest, db: Session = Depends(database.get_db)): 
    db_game = db.query(models.Game).filter(models.Game.id == game_id).first()
    if not db_game:
        raise HTTPException(status_code=404, detail="Game not found")
        
    if db_game.admin_id != body.admin_id:
        raise HTTPException(status_code=403, detail="Unauthorized")
        
    db_game.is_revealed = True
    db.commit()
    return {"status": "revealed"}

@app.post("/games/{game_id}/reset")
def reset_game(game_id: str, body: schemas.ResetRequest, db: Session = Depends(database.get_db)):
    db_game = db.query(models.Game).filter(models.Game.id == game_id).first()
    if not db_game:
        raise HTTPException(status_code=404, detail="Game not found")
        
    if db_game.admin_id != body.admin_id:
        raise HTTPException(status_code=403, detail="Unauthorized")
        
    db.query(models.Vote).filter(models.Vote.game_id == game_id).delete()
    db_game.is_revealed = False
    
    db.commit()
    return {"status": "reset"}

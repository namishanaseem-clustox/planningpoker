from pydantic import BaseModel
from typing import List, Optional

class VoteSchema(BaseModel):
    voter_id: str
    player_name: str
    vote_value: Optional[str] = None
    
    class Config:
        from_attributes = True

class GameBase(BaseModel):
    lobby_name: str

class GameCreate(GameBase):
    admin_name: str

class GameResponse(GameBase):
    id: str
    admin_id: str
    is_revealed: bool
    votes: List[VoteSchema] = []

    class Config:
        from_attributes = True

class JoinRequest(BaseModel):
    player_name: str
    voter_id: str

class VoteRequest(BaseModel):
    voter_id: str
    vote_value: str

class ResetRequest(BaseModel):
    admin_id: str

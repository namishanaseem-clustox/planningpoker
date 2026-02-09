import uuid
from sqlalchemy import Column, String, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from .database import Base

class Game(Base):
    __tablename__ = "games"

    id = Column(String, primary_key=True, index=True)
    lobby_name = Column(String, index=True)
    admin_id = Column(String)
    is_revealed = Column(Boolean, default=False)

    votes = relationship("Vote", back_populates="game", cascade="all, delete-orphan")

class Vote(Base):
    __tablename__ = "votes"

    id = Column(String, primary_key=True, index=True, default=lambda: str(uuid.uuid4()))
    game_id = Column(String, ForeignKey("games.id"))
    voter_id = Column(String)
    player_name = Column(String)
    vote_value = Column(String, nullable=True)

    game = relationship("Game", back_populates="votes")

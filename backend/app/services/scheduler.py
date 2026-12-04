from datetime import datetime
from fsrs import Scheduler, Card as FSRSCard, Rating

scheduler = Scheduler()

def compute_next_review(fsrs_state_json: str, rating_value: int) -> tuple[datetime, str]:
    fsrs_card = (
        FSRSCard.from_json(fsrs_state_json)
        if fsrs_state_json and fsrs_state_json != "{}"
        else FSRSCard()
    )
    updated_card, _ = scheduler.review_card(fsrs_card, Rating(rating_value))
    return updated_card.due, updated_card.to_json()
from uuid import UUID


def to_uuid(value: str | None) -> UUID | None:
    if not value:
        return None
    try:
        return UUID(value)
    except ValueError:
        return None


def omit_none(value: dict) -> dict:
    return {k: v for k, v in value.items() if v is not None}

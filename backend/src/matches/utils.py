from uuid import UUID


# ELO — система рейтинга, разработанная Арпадом Эло для шахмат.
# Идея: ожидаемый результат считается по разнице рейтингов,
# фактический результат (0/0.5/1) сравнивается с ожидаемым,
# разница умножается на K-фактор и прибавляется к рейтингу.
# K=32 — стандартное значение для быстрых игр. Чем больше K — тем сильнее колебания.
def calculate_elo(
    p1_elo: int, p2_elo: int, winner_id: UUID | None, player1_id: UUID, k: int = 32
) -> tuple[int, int]:
    # Ожидаемая вероятность победы p1. При равных рейтингах = 0.5.
    p1_expected = 1 / (1 + 10 ** ((p2_elo - p1_elo) / 400))
    p2_expected = 1 - p1_expected

    if winner_id is None:
        p1_score, p2_score = 0.5, 0.5  # ничья
    elif winner_id == player1_id:
        p1_score, p2_score = 1, 0  # победа p1
    else:
        p1_score, p2_score = 0, 1  # победа p2

    # Новый рейтинг = старый + K * (фактический - ожидаемый).
    p1_new_elo = round(p1_elo + k * (p1_score - p1_expected))
    p2_new_elo = round(p2_elo + k * (p2_score - p2_expected))

    return p1_new_elo, p2_new_elo

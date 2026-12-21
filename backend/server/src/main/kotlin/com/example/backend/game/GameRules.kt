package com.example.backend.game

import com.example.backend.models.Card

data class PossessionDecision(
    val finished: Boolean,
    val points: Int = 0,
    val reason: String = ""
)

fun decideGamePossession(
    currentAttack: Int,
    initialAttack: Int,
    currentDefence: Int,
    initialDefence: Int,
    attempt: Int
): PossessionDecision {
    require(initialAttack > 0 && initialDefence > 0)
    require(currentAttack >= 0 && currentDefence >= 0)
    require(attempt in 1..4)
    return when {
        currentAttack.toLong() * 2 <= initialAttack.toLong() ->
            PossessionDecision(true, 0, "Перехват: потеряно не менее 50% АТК")
        currentDefence.toLong() * 10 <= initialDefence.toLong() * 3 ->
            PossessionDecision(true, 6, "Пробито не менее 70% ЗЩТ")
        attempt == 4 -> PossessionDecision(true,
            if (currentDefence.toLong() * 2 <= initialDefence.toLong()) 3 else 0,
            "Четвёртая попытка завершена")
        else -> PossessionDecision(false)
    }
}

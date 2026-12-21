package com.example.backend.game

import com.example.backend.models.Card
import kotlin.random.Random

internal class BattlePlayer(val id: Int, cards: List<Card>, counts: Map<String,Int>? = null) {
    var score = 0
    var people = 10
    var fuel = 10
    var discarded = 0
    val reserve = (counts ?: cards.associate { it.id to if (it.role == "UNIT") 4 else 1 }).toMutableMap()
    val units = mutableListOf<BattleUnit>()
    val orders = mutableMapOf<String, String>()
}

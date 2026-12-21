package com.example.backend.game

import com.example.backend.models.Card
import kotlin.random.Random

internal data class BattleUnit(val id: String, val cardId: String, var slot: String, var hp: Int)

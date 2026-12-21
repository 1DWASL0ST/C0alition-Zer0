package com.example.backend.routes

import com.example.backend.game.*
import com.example.backend.services.GameService
import com.example.backend.models.Card
import com.example.backend.DTO.*

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class GameRulesTest {
    @Test fun touchdownAtExactThreshold() {
        val d = decideGamePossession(100, 100, 30, 100, 2)
        assertTrue(d.finished)
        assertEquals(6, d.points)
    }
    @Test fun interceptionTakesPriority() {
        val d = decideGamePossession(50, 100, 0, 100, 4)
        assertTrue(d.finished)
        assertEquals(0, d.points)
        assertTrue(d.reason.startsWith("Перехват"))
    }
    @Test fun halfDefenceOnFourthAttempt() {
        assertEquals(3, decideGamePossession(51, 100, 50, 100, 4).points)
    }
    @Test fun notEnoughDamage() {
        assertEquals(0, decideGamePossession(100, 100, 51, 100, 4).points)
    }
    @Test fun halfDefenceDoesNotEndEarly() {
        assertFalse(decideGamePossession(100, 100, 50, 100, 3).finished)
    }
    @Test fun belowTouchdownThresholdContinues() {
        assertFalse(decideGamePossession(100, 100, 31, 100, 1).finished)
    }
    @Test fun reinforcementCanRaiseCurrentValues() {
        assertFalse(decideGamePossession(120, 100, 120, 100, 2).finished)
    }
}

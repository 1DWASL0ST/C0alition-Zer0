package com.example.backend.routes

import com.example.backend.game.*
import com.example.backend.services.GameService
import com.example.backend.models.Card
import com.example.backend.DTO.*

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class GameCombatTest {
    private fun card(id: String, attack: Int, hp: Int, speed: Int, type: String = "INFANTRY") =
        Card(id, id, attack, hp, 1, 0, speed = speed, unitType = type)

    @Test fun fasterKillPreventsAttack() {
        val a = Combatant("a", 1, card("a", 20, 10, 90), 10)
        val b = Combatant("b", 2, card("b", 20, 10, 30), 10)
        val r = resolveSpeedCombat(listOf(a,b), mapOf("a" to "b", "b" to "a"))
        assertEquals(10, r.remainingHp["a"])
        assertEquals(0, r.remainingHp["b"])
        assertEquals(1, r.events.size)
    }
    @Test fun survivingSlowerUnitStillAttacks() {
        val a = Combatant("a", 1, card("a", 3, 10, 90), 10)
        val b = Combatant("b", 2, card("b", 4, 10, 30), 10)
        val r = resolveSpeedCombat(listOf(a,b), mapOf("a" to "b", "b" to "a"))
        assertEquals(6, r.remainingHp["a"])
        assertEquals(7, r.remainingHp["b"])
        assertTrue(r.events[0].hitAtMs < r.events[1].hitAtMs)
    }
    @Test fun sameSpeedTradesSimultaneously() {
        val a = Combatant("a", 1, card("a", 20, 10, 30), 10)
        val b = Combatant("b", 2, card("b", 20, 10, 30), 10)
        val r = resolveSpeedCombat(listOf(a,b), mapOf("a" to "b", "b" to "a"))
        assertEquals(0, r.remainingHp["a"])
        assertEquals(0, r.remainingHp["b"])
        assertEquals(2, r.events.size)
        assertEquals(r.events[0].hitAtMs, r.events[1].hitAtMs)
    }
    @Test fun fightersUseTargetPenalties() {
        val fighter = card("f", 9, 10, 95, "AIRCRAFT")
        assertEquals(9, effectiveDamage(fighter, card("air",1,10,20,"AIRCRAFT")))
        assertEquals(4, effectiveDamage(fighter, card("inf",1,10,20)))
        assertEquals(0, effectiveDamage(fighter, card("tank",1,10,20,"ARMOR")))
        assertEquals(0, effectiveDamage(fighter, card("gun",1,10,0,"ARTILLERY")))
    }
    @Test fun artilleryAlwaysHasZeroCombatSpeed() {
        assertEquals(0, combatSpeed(card("gun",10,10,999,"ARTILLERY")))
    }
    @Test fun noAutomaticRetargetAfterTargetDies() {
        val a = Combatant("a",1,card("a",10,10,90),10)
        val b = Combatant("b",1,card("b",10,10,20),10)
        val c = Combatant("c",2,card("c",1,10,10),10)
        val d = Combatant("d",2,card("d",1,10,10),10)
        val r=resolveSpeedCombat(listOf(a,b,c,d),mapOf("a" to "c","b" to "c"))
        assertEquals(1,r.events.size)
        assertEquals(10,r.remainingHp["d"])
    }
    @Test fun sameSpeedDamageIsSummed() {
        val a=Combatant("a",1,card("a",6,10,30),10)
        val b=Combatant("b",1,card("b",6,10,30),10)
        val c=Combatant("c",2,card("c",10,10,30),10)
        val r=resolveSpeedCombat(listOf(a,b,c),mapOf("a" to "c","b" to "c","c" to "a"))
        assertEquals(0,r.remainingHp["c"])
        assertEquals(0,r.remainingHp["a"])
        assertEquals(3,r.events.size)
    }
    @Test fun friendlyTargetAndMissingOrderDoNotDealDamage() {
        val a=Combatant("a",1,card("a",10,10,30),10)
        val b=Combatant("b",1,card("b",10,10,30),10)
        val r=resolveSpeedCombat(listOf(a,b),mapOf("a" to "b"))
        assertEquals(0,r.events.size)
        assertEquals(10,r.remainingHp["b"])
    }
}

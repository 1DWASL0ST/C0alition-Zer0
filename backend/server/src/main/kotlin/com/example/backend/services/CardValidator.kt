package com.example.backend.services

import com.example.backend.models.Card

class CardValidator {
    fun validate(c: Card) {
        require(c.id.matches(Regex("[A-Za-z0-9_-]{1,64}"))) { "Некорректный id карты" }
        require(c.name.isNotBlank() && c.name.length <= 120 && c.description.length <= 4000) { "Некорректный текст карты" }
        require(c.attack in 0..10000 && c.hp in 1..10000 && c.people in 0..100 && c.fuel in 0..100 && c.people+c.fuel>0) { "Некорректные характеристики" }
        require(c.speed in 0..1000 && (c.unitType != "ARTILLERY" || c.speed==0)) { "Некорректная скорость" }
        require(c.role in listOf("UNIT","GENERAL","SPECIAL")) { "Некорректная роль" }
        require(c.unitType in listOf("INFANTRY","ARMOR","ARTILLERY","AIRCRAFT")) { "Некорректный тип" }
        require(c.faction in listOf("USA","WPRA","FFF","HRMA")) { "Некорректная фракция" }
        require(!c.bypass || c.unitType in listOf("ARTILLERY","AIRCRAFT")) { "Этот тип не обходит прикрытие" }
        require(c.role!="GENERAL" || c.attack==0) { "Генерал не атакует" }
        require(c.role!="UNIT" || (c.positions.isNotEmpty() && c.positions.distinct().size==c.positions.size && c.positions.all { it in listOf("FRONT","REAR") })) { "Некорректные позиции" }
    }
}

package com.example.backend.services

import com.example.backend.DTO.DeckRequest
import com.example.backend.models.Card

class DeckValidator {
    fun validate(request: DeckRequest, catalog: List<Card>) {
        require(request.name.trim().length in 1..60) { "Название колоды: 1–60 символов" }
        require(request.cards.size in 1..46) { "Некорректный размер списка" }
        require(request.cards.map { it.cardId }.distinct().size==request.cards.size) { "Повтор id карты" }
        val byId=catalog.associateBy { it.id }
        var generals=0; var specials=0; var units=0
        request.cards.forEach { e ->
            val c=byId[e.cardId] ?: throw IllegalArgumentException("Карта ${e.cardId} отсутствует в каталоге")
            require(e.count in 1..if(c.role=="UNIT") 4 else 1) { "Недопустимое число копий ${e.cardId}" }
            when(c.role) { "GENERAL" -> generals+=e.count; "SPECIAL" -> specials+=e.count; "UNIT" -> units+=e.count }
        }
        require(generals==1 && specials==1 && units in 1..44) { "Нужны 1 генерал, 1 спецназ и 1–44 обычных карты" }
    }
}

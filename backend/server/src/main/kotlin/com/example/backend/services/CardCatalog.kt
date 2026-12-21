package com.example.backend.services

import com.example.backend.models.Card
import com.example.backend.repositories.CardRepository

class CardCatalog(private val repository: CardRepository, private val validator: CardValidator) {
    suspend fun load(): List<Card> {
        val cards=repository.list()
        require(cards.isNotEmpty()) { "Cards пуста: импортируйте новый каталог" }
        require(cards.map { it.id }.distinct().size==cards.size) { "Повторяющиеся id карт" }
        cards.forEach(validator::validate)
        return cards
    }
}

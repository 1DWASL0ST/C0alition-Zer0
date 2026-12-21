package com.example.backend.plugins

import com.example.backend.services.*
import com.example.backend.routes.gameRoutes
import io.ktor.server.application.*
import io.ktor.server.routing.*
import kotlinx.coroutines.runBlocking

fun Application.configureGame(jwt: JwtService,catalog: CardCatalog,decks: DeckService) {
    val cards=runBlocking { catalog.load() }
    val game=GameService(catalog=cards,deckLoader={ owner ->
        val counts=decks.selected(owner)
        require(counts.keys.all { id -> cards.any { it.id==id } }) { "Каталог изменился: перезапустите backend" }
        DeckValidator().validate(com.example.backend.DTO.DeckRequest("Selected",counts.map { com.example.backend.DTO.DeckEntry(it.key,it.value) }),cards)
        counts
    })
    monitor.subscribe(ApplicationStopped) { game.close() }
    routing { gameRoutes(jwt,game) }
}

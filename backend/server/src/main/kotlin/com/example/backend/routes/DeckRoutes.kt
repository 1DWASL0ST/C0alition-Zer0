package com.example.backend.routes

import com.example.backend.DTO.DeckRequest
import com.example.backend.services.DeckService
import com.example.backend.services.ApiException
import io.ktor.http.*
import io.ktor.server.auth.*
import io.ktor.server.auth.jwt.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*

private fun RoutingCall.deckOwner(): Int = principal<JWTPrincipal>()?.payload?.getClaim("userId")?.asString()?.toIntOrNull()
    ?: throw ApiException(HttpStatusCode.Unauthorized,"Необходим вход")

fun Route.deckRoutes(service: DeckService) {
    route("/api/decks") {
        get { call.respond(service.list(call.deckOwner())) }
        post { call.respond(HttpStatusCode.Created,service.save(call.deckOwner(),null,call.receive<DeckRequest>())) }
        put("/{id}") { call.respond(service.save(call.deckOwner(),call.parameters["id"]!!,call.receive<DeckRequest>())) }
        delete("/{id}") { service.delete(call.deckOwner(),call.parameters["id"]!!);call.respond(HttpStatusCode.NoContent) }
        post("/{id}/select") { call.respond(service.select(call.deckOwner(),call.parameters["id"]!!)) }
    }
}

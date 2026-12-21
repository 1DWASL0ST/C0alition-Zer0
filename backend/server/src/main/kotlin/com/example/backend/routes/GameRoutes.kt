package com.example.backend.routes

import com.example.backend.services.GameService
import com.example.backend.services.JwtService
import io.ktor.server.routing.*
import io.ktor.server.websocket.*
import io.ktor.websocket.*
import kotlinx.coroutines.CancellationException

fun Route.gameRoutes(jwtService: JwtService, gameService: GameService) {
    webSocket("/ws/game") {
        val token = call.request.queryParameters["token"]
        val id = try { token?.let { jwtService.verifyAccessToken(it) }?.toIntOrNull() }
        catch (e: CancellationException) { throw e }
        catch (_: Exception) { null }
        if (id == null) {
            close(CloseReason(CloseReason.Codes.VIOLATED_POLICY, "Invalid token"))
            return@webSocket
        }
        gameService.connect(id, this)
        try {
            for (frame in incoming) {
                if (frame is Frame.Text) {
                    val text = frame.readText()
                    if (text.length > 8192) {
                        close(CloseReason(CloseReason.Codes.TOO_BIG, "Command too large")); break
                    }
                    gameService.command(id, this, text)
                }
            }
        } finally { gameService.disconnect(id, this) }
    }
}


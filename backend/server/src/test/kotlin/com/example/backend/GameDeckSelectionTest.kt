package com.example.backend.routes

import com.example.backend.services.*
import io.ktor.server.testing.*
import io.ktor.server.application.*
import io.ktor.server.routing.*
import io.ktor.server.websocket.WebSockets as ServerSockets
import io.ktor.client.plugins.websocket.WebSockets as ClientSockets
import io.ktor.client.plugins.websocket.webSocket
import io.ktor.websocket.*
import kotlinx.coroutines.withTimeout
import kotlinx.serialization.json.*
import kotlin.test.*

class GameDeckSelectionTest {
    @Test fun matchmakingUsesChosenDeckInsteadOfStarterCopies()=testApplication {
        val jwt=JwtService("local-functional-test-secret-only")
        val service=GameService(deployMs=60_000,deckLoader={ mapOf("rifle" to 1,"general" to 1,"special" to 1) })
        application { install(ServerSockets);routing { gameRoutes(jwt,service) } }
        val client=createClient { install(ClientSockets) }
        try {
            client.webSocket("/ws/game?token=${jwt.generateToken("11","first")}") {
                suspend fun io.ktor.websocket.WebSocketSession.next()=withTimeout(6000) { Json.parseToJsonElement((incoming.receive() as Frame.Text).readText()).jsonObject }
                val a=this;next();send(Frame.Text("""{"type":"FIND"}"""));next()
                client.webSocket("/ws/game?token=${jwt.generateToken("12","second")}") {
                    next();send(Frame.Text("""{"type":"FIND"}"""));val bView=next();val aView=a.next()
                    for(view in listOf(aView,bView)) {
                        val reserve=view["you"]!!.jsonObject["reserve"]!!.jsonObject
                        assertEquals(3,reserve.size)
                        assertEquals(1,reserve["rifle"]!!.jsonPrimitive.int)
                        assertNull(reserve["tank"])
                    }
                }
            }
        } finally { service.close() }
    }
}

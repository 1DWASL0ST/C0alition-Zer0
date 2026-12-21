package com.example.backend.routes

import com.example.backend.game.*
import com.example.backend.services.GameService
import com.example.backend.models.Card
import com.example.backend.DTO.*

import com.example.backend.services.JwtService
import io.ktor.server.testing.*
import io.ktor.server.application.*
import io.ktor.server.routing.*
import io.ktor.server.websocket.WebSockets as ServerSockets
import io.ktor.client.plugins.websocket.WebSockets as ClientSockets
import io.ktor.client.plugins.websocket.webSocket
import io.ktor.websocket.*
import kotlinx.coroutines.withTimeout
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.*
import kotlin.test.*

class GameNetworkCheckTest {
 @Test fun matchDeployAndHideEnemyReserve() = testApplication {
  val svc=GameService(deployMs=60_000)
  application { install(ServerSockets); routing { gameRoutes(JwtService("local-functional-test-secret-only"),svc) } }
  val c=createClient { install(ClientSockets) }
  suspend fun io.ktor.websocket.WebSocketSession.next()=withTimeout(5000) { Json.parseToJsonElement((incoming.receive() as Frame.Text).readText()).jsonObject }
  try {
   c.webSocket("/ws/game?token=${JwtService("local-functional-test-secret-only").generateToken("1000","test")}") {
    val first=this
    assertEquals("IDLE",next()["type"]!!.jsonPrimitive.content)
    send(Frame.Text("""{"type":"FIND"}"""))
    assertEquals("SEARCHING",next()["type"]!!.jsonPrimitive.content)
    c.webSocket("/ws/game?token=${JwtService("local-functional-test-secret-only").generateToken("1003","test")}") {
     assertEquals("IDLE",next()["type"]!!.jsonPrimitive.content)
     send(Frame.Text("""{"type":"FIND"}"""))
     val secondView=next()
     val firstView=first.next()
     assertEquals(firstView["matchId"],secondView["matchId"])
     assertEquals(0,firstView["opponent"]!!.jsonObject["reserve"]!!.jsonObject.size)
     val revision=firstView["revision"]!!.jsonPrimitive.long
     first.send(Frame.Text(Json.encodeToString(GameCommand("DEPLOY",revision,cardId="tank",slot="F0"))))
     val own=first.next();val peer=next()
     val unit=own["you"]!!.jsonObject["units"]!!.jsonArray.single().jsonObject
     assertEquals("tank",unit["cardId"]!!.jsonPrimitive.content)
     assertEquals(8,own["you"]!!.jsonObject["people"]!!.jsonPrimitive.int)
     assertEquals(6,own["you"]!!.jsonObject["fuel"]!!.jsonPrimitive.int)
     val rev2=own["revision"]!!.jsonPrimitive.long
     first.send(Frame.Text(Json.encodeToString(GameCommand("DEPLOY",rev2,cardId="plane",slot="F1"))))
     assertEquals("ERROR",first.next()["type"]!!.jsonPrimitive.content)
     first.send(Frame.Text("""{"type":"STATE"}"""))
     assertEquals(1,first.next()["you"]!!.jsonObject["units"]!!.jsonArray.size)
     assertEquals(1,peer["opponent"]!!.jsonObject["units"]!!.jsonArray.size)
     first.send(Frame.Text("""{"type":"LEAVE"}"""))
     assertEquals("FINISHED",first.next()["phase"]!!.jsonPrimitive.content)
     assertEquals("IDLE",first.next()["type"]!!.jsonPrimitive.content)
     val end=next()
     assertEquals(1003,end["winnerId"]!!.jsonPrimitive.int)
    }
   }
  } finally {svc.close()}
 }
 @Test fun simultaneousBattleKeepsDamageBetweenAttempts() = testApplication {
  val svc=GameService(deployMs=1500,ordersMs=1500)
  application { install(ServerSockets); routing { gameRoutes(JwtService("local-functional-test-secret-only"),svc) } }
  val c=createClient { install(ClientSockets) }
  suspend fun io.ktor.websocket.WebSocketSession.next()=withTimeout(6000) { Json.parseToJsonElement((incoming.receive() as Frame.Text).readText()).jsonObject }
  try {
   c.webSocket("/ws/game?token=${JwtService("local-functional-test-secret-only").generateToken("1","test")}") {
    val a=this; next(); send(Frame.Text("""{"type":"FIND"}""")); next()
    c.webSocket("/ws/game?token=${JwtService("local-functional-test-secret-only").generateToken("2","test")}") {
     val b=this;next(); send(Frame.Text("""{"type":"FIND"}"""));next()
     val initial=a.next()
     a.send(Frame.Text(Json.encodeToString(GameCommand("DEPLOY",initial["revision"]!!.jsonPrimitive.long,cardId="gun",slot="F0"))))
     a.next();val bView=b.next()
     b.send(Frame.Text(Json.encodeToString(GameCommand("DEPLOY",bView["revision"]!!.jsonPrimitive.long,cardId="gun",slot="F0"))))
     a.next();b.next()
     val ordersA=a.next();val ordersB=b.next()
     assertEquals("ORDERS",ordersA["phase"]!!.jsonPrimitive.content)
     val au=ordersA["you"]!!.jsonObject["units"]!!.jsonArray.single().jsonObject["id"]!!.jsonPrimitive.content
     val bu=ordersB["you"]!!.jsonObject["units"]!!.jsonArray.single().jsonObject["id"]!!.jsonPrimitive.content
     a.send(Frame.Text(Json.encodeToString(GameCommand("ORDER",ordersA["revision"]!!.jsonPrimitive.long,unitId=au,targetId=bu))))
     a.next();val afterA=b.next()
     assertEquals(0,afterA["opponent"]!!.jsonObject["orders"]!!.jsonObject.size)
     b.send(Frame.Text(Json.encodeToString(GameCommand("ORDER",afterA["revision"]!!.jsonPrimitive.long,unitId=bu,targetId=au))))
     a.next();b.next()
     val animation=a.next();b.next()
     assertEquals("RESOLVING",animation["phase"]!!.jsonPrimitive.content)
     assertEquals(2,animation["combatEvents"]!!.jsonArray.size)
     val resolved=a.next();b.next()
     assertEquals(2,resolved["attempt"]!!.jsonPrimitive.int)
     assertEquals("DEPLOY",resolved["phase"]!!.jsonPrimitive.content)
     assertEquals(4,resolved["you"]!!.jsonObject["units"]!!.jsonArray.single().jsonObject["hp"]!!.jsonPrimitive.int)
     assertEquals(4,resolved["opponent"]!!.jsonObject["units"]!!.jsonArray.single().jsonObject["hp"]!!.jsonPrimitive.int)
    }
   }
  } finally {svc.close()}
 }

}

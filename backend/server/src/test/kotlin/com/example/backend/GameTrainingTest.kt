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
import kotlinx.coroutines.delay
import kotlinx.coroutines.withTimeout
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.*
import kotlin.test.*

class GameTrainingTest {
 @Test fun randomTrainingMoveFireRestartAndLeave() = testApplication {
  val jwt = JwtService("local-functional-test-secret-only")
  val svc = GameService(catalog=starterCards().filter { it.id=="rifle" },deployMs=100,ordersMs=100)
  application { install(ServerSockets); routing { gameRoutes(jwt,svc) } }
  val client=createClient { install(ClientSockets) }
  try {
   client.webSocket("/ws/game?token=${jwt.generateToken("77","trainee")}") {
    suspend fun next()=withTimeout(6000) { Json.parseToJsonElement((incoming.receive() as Frame.Text).readText()).jsonObject }
    suspend fun command(type:String,state:JsonObject?=null,unit:String?=null,slot:String?=null,target:String?=null) {
     send(Frame.Text(Json.encodeToString(GameCommand(type,revision=state?.get("revision")?.jsonPrimitive?.long,unitId=unit,slot=slot,targetId=target))))
    }
    fun units(s:JsonObject,who:String)=s[who]!!.jsonObject["units"]!!.jsonArray
    next(); command("TRAIN");var state=next()
    assertTrue(state["training"]!!.jsonPrimitive.boolean)
    assertEquals("DEPLOY",state["phase"]!!.jsonPrimitive.content)
    assertEquals(4,units(state,"you").size)
    val originalEnemy=units(state,"opponent")
    delay(350);command("STATE");state=next()
    assertEquals("DEPLOY",state["phase"]!!.jsonPrimitive.content)
    val own=units(state,"you").first().jsonObject
    command("MOVE",state,own["id"]!!.jsonPrimitive.content,"F3");state=next()
    assertEquals("F3",units(state,"you").first().jsonObject["slot"]!!.jsonPrimitive.content)
    assertEquals(originalEnemy,units(state,"opponent"))
    command("TRAIN_ORDERS",state);state=next()
    command("TRAIN_ATTACK",state);assertEquals("ERROR",next()["type"]!!.jsonPrimitive.content)
    val target=units(state,"opponent").first().jsonObject["id"]!!.jsonPrimitive.content
    command("ORDER",state,own["id"]!!.jsonPrimitive.content,target=target);state=next()
    command("TRAIN_ATTACK",state);state=next()
    assertEquals("RESOLVING",state["phase"]!!.jsonPrimitive.content)
    assertEquals(1,state["combatEvents"]!!.jsonArray.size)
    assertEquals(own["id"],state["combatEvents"]!!.jsonArray.first().jsonObject["attackerId"])
    state=next();assertEquals("DEPLOY",state["phase"]!!.jsonPrimitive.content)
    assertEquals(14,units(state,"you").first().jsonObject["hp"]!!.jsonPrimitive.int)
    assertEquals(9,units(state,"opponent").first().jsonObject["hp"]!!.jsonPrimitive.int)
    assertEquals(originalEnemy.map{it.jsonObject["slot"]},units(state,"opponent").map{it.jsonObject["slot"]})
    val oldId=state["matchId"]
    command("TRAIN");state=next();assertNotEquals(oldId,state["matchId"])
    assertTrue(units(state,"opponent").all{it.jsonObject["hp"]!!.jsonPrimitive.int==14})
    command("LEAVE");assertEquals("FINISHED",next()["phase"]!!.jsonPrimitive.content)
    assertEquals("IDLE",next()["type"]!!.jsonPrimitive.content)
   }
  } finally {svc.close()}
 }
}

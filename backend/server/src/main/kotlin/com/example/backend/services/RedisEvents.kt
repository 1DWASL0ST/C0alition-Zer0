package com.example.backend.services

import io.lettuce.core.RedisClient
import io.lettuce.core.api.StatefulRedisConnection
import io.lettuce.core.pubsub.RedisPubSubAdapter
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

class RedisEvents(
    private val redisClient: RedisClient,
    private val pubConnection: StatefulRedisConnection<String, String>
) {
    private val json = Json { encodeDefaults = true }

    private fun chatChannel(userId: Int) = "chat:user:$userId"
    private fun friendsChannel(userId: Int) = "friends:user:$userId"

    fun publishChat(toUserId: Int, payload: String) {
        pubConnection.async().publish(chatChannel(toUserId), payload)
    }

    fun publishFriendship(toUserId: Int, fromUserId: Int, event: String) {
        val payload = json.encodeToString(
            mapOf(
                "type" to "friendship",
                "event" to event,
                "toUserId" to toUserId,
                "fromUserId" to fromUserId
            )
        )
        pubConnection.async().publish(friendsChannel(toUserId), payload)
    }

    // Подписка только на чат
    fun subscribeChat(
        userId: Int,
        scope: CoroutineScope,
        onMessage: suspend (String) -> Unit
    ): () -> Unit = subscribeTo(listOf(chatChannel(userId)), scope, onMessage)

    // Подписка только на дружбу
    fun subscribeFriends(
        userId: Int,
        scope: CoroutineScope,
        onMessage: suspend (String) -> Unit
    ): () -> Unit = subscribeTo(listOf(friendsChannel(userId)), scope, onMessage)

    // Общая внутренняя реализация
    private fun subscribeTo(
        channels: List<String>,
        scope: CoroutineScope,
        onMessage: suspend (String) -> Unit
    ): () -> Unit {
        val pubSub = redisClient.connectPubSub()
        val listener = object : RedisPubSubAdapter<String, String>() {
            override fun message(channel: String, message: String) {
                scope.launch(Dispatchers.IO) { onMessage(message) }
            }
        }
        pubSub.addListener(listener)
        pubSub.async().subscribe(*channels.toTypedArray())

        return {
            pubSub.async().unsubscribe(*channels.toTypedArray())
            pubSub.close()
        }
    }
}
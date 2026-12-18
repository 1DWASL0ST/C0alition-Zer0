package com.example.backend.services

import io.lettuce.core.RedisClient
import io.lettuce.core.api.StatefulRedisConnection
import io.lettuce.core.pubsub.RedisPubSubAdapter
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import org.slf4j.LoggerFactory

@Serializable
private data class FriendshipEvent(
    val type: String = "friendship",
    val event: String,
    val toUserId: Int,
    val fromUserId: Int
)

class RedisEvents(
    private val redisClient: RedisClient,
    private val pubConnection: StatefulRedisConnection<String, String>
) {
    private val json = Json {
        encodeDefaults = true
    }

    private val logger =
        LoggerFactory.getLogger(RedisEvents::class.java)

    private fun chatChannel(userId: Int): String =
        "chat:user:$userId"

    private fun friendsChannel(userId: Int): String =
        "friends:user:$userId"

    fun publishChat(
        toUserId: Int,
        payload: String
    ) {
        publish(
            channel = chatChannel(toUserId),
            payload = payload
        )
    }

    fun publishFriendship(
        toUserId: Int,
        fromUserId: Int,
        event: String
    ) {
        val payload = json.encodeToString(
            FriendshipEvent(
                event = event,
                toUserId = toUserId,
                fromUserId = fromUserId
            )
        )

        publish(
            channel = friendsChannel(toUserId),
            payload = payload
        )
    }

    private fun publish(
        channel: String,
        payload: String
    ) {
        pubConnection.async()
            .publish(channel, payload)
            .whenComplete { _, error ->
                if (error != null) {
                    logger.error(
                        "Ошибка публикации Redis в канал $channel",
                        error
                    )
                }
            }
    }

    fun subscribeChat(
        userId: Int,
        scope: CoroutineScope,
        onMessage: suspend (String) -> Unit
    ): () -> Unit =
        subscribeTo(
            channels = listOf(chatChannel(userId)),
            scope = scope,
            onMessage = onMessage
        )

    fun subscribeFriends(
        userId: Int,
        scope: CoroutineScope,
        onMessage: suspend (String) -> Unit
    ): () -> Unit =
        subscribeTo(
            channels = listOf(friendsChannel(userId)),
            scope = scope,
            onMessage = onMessage
        )

    private fun subscribeTo(
        channels: List<String>,
        scope: CoroutineScope,
        onMessage: suspend (String) -> Unit
    ): () -> Unit {
        val pubSub = redisClient.connectPubSub()

        val listener = object :
            RedisPubSubAdapter<String, String>() {

            override fun message(
                channel: String,
                message: String
            ) {
                scope.launch {
                    try {
                        onMessage(message)
                    } catch (e: CancellationException) {
                        throw e
                    } catch (e: Exception) {
                        logger.error(
                            "Ошибка обработки события из канала $channel",
                            e
                        )
                    }
                }
            }
        }

        pubSub.addListener(listener)

        val subscription = pubSub.async()
            .subscribe(*channels.toTypedArray())

        subscription.whenComplete { _, error ->
            if (error != null) {
                logger.error(
                    "Ошибка подписки Redis на каналы $channels",
                    error
                )
            }
        }

        return {
            pubSub.removeListener(listener)

            // Закрытие отдельного Pub/Sub-соединения
            // снимает все его подписки.
            pubSub.close()
        }
    }
}
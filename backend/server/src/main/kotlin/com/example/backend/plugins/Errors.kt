package com.example.backend.plugins

import com.example.backend.services.ApiException
import com.example.backend.DTO.ApiError
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.*
import io.ktor.server.plugins.*
import io.ktor.server.plugins.statuspages.*
import io.ktor.server.response.*
import kotlinx.coroutines.CancellationException
import java.sql.SQLException
import com.mongodb.MongoWriteException

fun Application.configureErrors() {
    install(StatusPages) {
        exception<ApiException> { call,e ->call.respond(e.status,ApiError(e.message)) }
        exception<IllegalArgumentException> { call,e ->call.respond(HttpStatusCode.BadRequest,ApiError(e.message ?: "Некорректные данные")) }
        exception<BadRequestException> { call,_ ->call.respond(HttpStatusCode.BadRequest,ApiError("Некорректный запрос")) }
        exception<SQLException> { call,e ->
            if(e.sqlState=="23505")call.respond(HttpStatusCode.Conflict,ApiError("Такая запись уже существует"))
            else { call.application.log.error("SQL request failed",e);call.respond(HttpStatusCode.InternalServerError,ApiError("Ошибка хранилища")) }
        }
        exception<MongoWriteException> { call,e ->
            if(e.error.code==11000)call.respond(HttpStatusCode.Conflict,ApiError("Такой id карты уже существует"))
            else { call.application.log.error("Mongo request failed",e);call.respond(HttpStatusCode.InternalServerError,ApiError("Ошибка хранилища")) }
        }
        exception<Throwable> { call,e ->
            if(e is CancellationException)throw e
            call.application.log.error("Request failed",e)
            call.respond(HttpStatusCode.InternalServerError,ApiError("Внутренняя ошибка сервера"))
        }
    }
}

package com.example.backend.repositories

import com.example.backend.database.SqlConnections
import com.example.backend.DTO.*
import com.example.backend.services.ApiException
import io.ktor.http.HttpStatusCode
import java.sql.Connection
import java.sql.ResultSet
import java.util.UUID
import kotlinx.serialization.json.Json
import kotlinx.serialization.encodeToString

class DeckRepository(private val connections: SqlConnections) {
    private val json=Json
    private fun read(rs: ResultSet)=DeckView(rs.getString("id"),rs.getString("name"),json.decodeFromString<List<DeckEntry>>(rs.getString("cards")),rs.getBoolean("selected"),rs.getLong("version"))
    private fun <T> ownedTransaction(owner: Int, block: (Connection)->T): T = connections.open().use { c ->
        c.autoCommit=false
        try {
            c.prepareStatement("SELECT id FROM users WHERE id=? FOR UPDATE").use { q ->
                q.setInt(1,owner);q.executeQuery().use { if(!it.next()) throw ApiException(HttpStatusCode.Unauthorized,"Пользователь не найден") }
            }
            val result=block(c);c.commit();result
        } catch(e: Exception) { c.rollback();throw e }
    }
    private fun find(c: Connection, owner: Int, id: String): DeckView = c.prepareStatement("SELECT * FROM decks WHERE user_id=? AND id=?::uuid").use { q ->
        q.setInt(1,owner);q.setString(2,id);q.executeQuery().use { if(it.next()) read(it) else throw ApiException(HttpStatusCode.NotFound,"Колода не найдена") }
    }
    fun list(owner: Int): List<DeckView> = ownedTransaction(owner) { c ->
        c.prepareStatement("SELECT * FROM decks WHERE user_id=? ORDER BY created_at,id").use { q ->
            q.setInt(1,owner);q.executeQuery().use { rs -> buildList { while(rs.next())add(read(rs)) } }
        }
    }
    fun save(owner: Int, id: String?, request: DeckRequest): DeckView = ownedTransaction(owner) { c ->
        val key=id ?: UUID.randomUUID().toString()
        if(id==null) {
            val count=c.prepareStatement("SELECT count(*) FROM decks WHERE user_id=?").use { q ->q.setInt(1,owner);q.executeQuery().use { it.next();it.getInt(1) } }
            if(count>=20)throw ApiException(HttpStatusCode.Conflict,"Не более 20 колод")
            c.prepareStatement("INSERT INTO decks(id,user_id,name,cards,selected) VALUES (?::uuid,?,?,?::jsonb,?)").use { q ->
                q.setString(1,key);q.setInt(2,owner);q.setString(3,request.name.trim());q.setString(4,json.encodeToString(request.cards));q.setBoolean(5,count==0);q.executeUpdate()
            }
        } else {
            val previous=find(c,owner,key)
            if(request.version!=previous.version)throw ApiException(HttpStatusCode.Conflict,"Колода изменена: обновите список")
            c.prepareStatement("UPDATE decks SET name=?,cards=?::jsonb,version=version+1,updated_at=now() WHERE id=?::uuid AND user_id=?").use { q ->
                q.setString(1,request.name.trim());q.setString(2,json.encodeToString(request.cards));q.setString(3,key);q.setInt(4,owner);q.executeUpdate()
            }
        }
        find(c,owner,key)
    }
    fun select(owner: Int,id: String): DeckView = ownedTransaction(owner) { c ->
        find(c,owner,id)
        c.prepareStatement("UPDATE decks SET selected=false,version=version+1,updated_at=now() WHERE user_id=? AND selected=true").use { q ->q.setInt(1,owner);q.executeUpdate() }
        c.prepareStatement("UPDATE decks SET selected=true,version=version+1,updated_at=now() WHERE user_id=? AND id=?::uuid").use { q ->q.setInt(1,owner);q.setString(2,id);q.executeUpdate() }
        find(c,owner,id)
    }
    fun delete(owner: Int,id: String) = ownedTransaction(owner) { c ->
        find(c,owner,id)
        c.prepareStatement("DELETE FROM decks WHERE user_id=? AND id=?::uuid").use { q ->q.setInt(1,owner);q.setString(2,id);q.executeUpdate();Unit }
    }
}

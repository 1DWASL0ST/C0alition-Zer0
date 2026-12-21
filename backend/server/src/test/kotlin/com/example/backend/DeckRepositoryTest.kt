package com.example.backend.repositories

import com.example.backend.DTO.*
import com.example.backend.database.SqlConnections
import com.example.backend.services.ApiException
import io.ktor.http.HttpStatusCode
import org.junit.Assume.assumeTrue
import kotlin.test.*
import java.util.UUID
import java.util.concurrent.Executors

class DeckRepositoryTest {
    private val connections=SqlConnections()
    private val repository=DeckRepository(connections)
    private var owner=0
    private var other=0
    @BeforeTest fun setup() {
        assumeTrue(System.getenv("RUN_DB_TESTS")=="1")
        fun user(): Int=connections.open().use { c ->
            c.prepareStatement("INSERT INTO users(email,username,password_hash,role) VALUES (?,?,'test','USER') RETURNING id").use { q ->
                val key=UUID.randomUUID().toString();q.setString(1,"$key@test.invalid");q.setString(2,key);q.executeQuery().use { it.next();it.getInt(1) }
            }
        }
        owner=user();other=user()
    }
    @AfterTest fun cleanup() {
        if(owner==0)return
        connections.open().use { c ->c.prepareStatement("DELETE FROM users WHERE id IN (?,?)").use { q ->q.setInt(1,owner);q.setInt(2,other);q.executeUpdate() } }
    }
    private fun request()=DeckRequest("Тест",listOf(DeckEntry("rifle",4),DeckEntry("general",1),DeckEntry("special",1)))
    @Test fun crudSelectionAndVersionConflict() {
        val first=repository.save(owner,null,request())
        assertTrue(first.selected)
        assertEquals(request().cards,repository.list(owner).single().cards)
        val second=repository.save(owner,null,request().copy(name="Другая"))
        assertFalse(second.selected)
        repository.select(owner,second.id)
        assertEquals(second.id,repository.list(owner).single { it.selected }.id)
        val current=repository.list(owner).first { it.id==first.id }
        repository.save(owner,first.id,request().copy(name="Новое имя",version=current.version))
        assertEquals(HttpStatusCode.Conflict,assertFailsWith<ApiException> { repository.save(owner,first.id,request().copy(version=current.version)) }.status)
        repository.delete(owner,first.id)
        assertEquals(1,repository.list(owner).size)
    }
    @Test fun anotherOwnerCannotReadOrModifyDeck() {
        val deck=repository.save(owner,null,request())
        assertTrue(repository.list(other).isEmpty())
        assertEquals(HttpStatusCode.NotFound,assertFailsWith<ApiException> { repository.delete(other,deck.id) }.status)
        assertEquals(HttpStatusCode.NotFound,assertFailsWith<ApiException> { repository.select(other,deck.id) }.status)
        assertEquals(HttpStatusCode.NotFound,assertFailsWith<ApiException> { repository.save(other,deck.id,request().copy(version=1)) }.status)
        assertEquals(1,repository.list(owner).size)
    }
    @Test fun concurrentSelectionLeavesExactlyOneSelectedDeck() {
        val a=repository.save(owner,null,request());val b=repository.save(owner,null,request())
        val pool=Executors.newFixedThreadPool(2)
        try {
            val results=listOf(a,b).map { d ->pool.submit<DeckView> { repository.select(owner,d.id) } }
            results.forEach { it.get() }
            assertEquals(1,repository.list(owner).count { it.selected })
        } finally { pool.shutdownNow() }
    }
    @Test fun deletingUserCascadesToDecks() {
        repository.save(owner,null,request())
        connections.open().use { c ->
            c.prepareStatement("DELETE FROM users WHERE id=?").use { q ->q.setInt(1,owner);q.executeUpdate() }
            c.prepareStatement("SELECT count(*) FROM decks WHERE user_id=?").use { q ->q.setInt(1,owner);q.executeQuery().use { it.next();assertEquals(0,it.getInt(1)) } }
        }
    }
}

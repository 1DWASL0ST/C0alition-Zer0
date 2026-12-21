package com.example.backend.repositories

import com.example.backend.models.User
import com.example.backend.database.SqlConnections

class UserRepository(private val connections: SqlConnections) {
    fun isAdmin(owner: Int): Boolean = connections.open().use { c ->
        c.prepareStatement("SELECT role FROM users WHERE id=?").use { q ->q.setInt(1,owner);q.executeQuery().use { it.next() && it.getString(1)=="ADMIN" } }
    }
    fun find(username: String): User? = connections.open().use { c ->
        c.prepareStatement("SELECT * FROM users WHERE username=?").use { q ->
            q.setString(1,username);q.executeQuery().use { rs -> if(rs.next())User(rs.getInt("id"),rs.getString("email"),rs.getString("username"),rs.getString("password_hash"),rs.getString("role")) else null }
        }
    }
    fun create(email: String,username: String,hash: String): Int = connections.open().use { c ->
        c.prepareStatement("INSERT INTO users(email,username,password_hash,role) VALUES (?,?,?,'USER') RETURNING id").use { q ->
            q.setString(1,email);q.setString(2,username);q.setString(3,hash);q.executeQuery().use { it.next();it.getInt(1) }
        }
    }
}

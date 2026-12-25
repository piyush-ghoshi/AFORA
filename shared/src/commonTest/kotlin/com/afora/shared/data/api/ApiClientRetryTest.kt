package com.afora.shared.data.api

import com.afora.shared.util.AppError
import com.afora.shared.util.Result
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.Serializable
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class ApiClientRetryTest {

    @Serializable
    private data class Probe(val ok: Boolean = true)

    @Test
    fun `GET succeeds on the third attempt after transient 5xx responses`() = runTest {
        var attempts = 0
        val engine = MockEngine {
            attempts++
            if (attempts < 3) {
                respond(
                    content = "Service unavailable",
                    status = HttpStatusCode.ServiceUnavailable,
                    headers = headersOf(HttpHeaders.ContentType, "text/plain")
                )
            } else {
                respond(
                    content = """{"ok":true}""",
                    status = HttpStatusCode.OK,
                    headers = headersOf(HttpHeaders.ContentType, "application/json")
                )
            }
        }
        val client = ApiClient(baseUrl = "http://test", engine = engine)

        val result = client.get<Probe>("/api/health")

        assertEquals(3, attempts)
        assertTrue(result is Result.Success)
        assertTrue((result as Result.Success).data.ok)
    }

    @Test
    fun `GET fails after retries are exhausted`() = runTest {
        var attempts = 0
        val engine = MockEngine {
            attempts++
            respond(
                content = "Bad gateway",
                status = HttpStatusCode.BadGateway,
                headers = headersOf(HttpHeaders.ContentType, "text/plain")
            )
        }
        val client = ApiClient(baseUrl = "http://test", engine = engine)

        val result = client.get<Probe>("/api/health")

        assertEquals(ApiClient.GET_MAX_RETRIES + 1, attempts)
        assertTrue(result is Result.Error)
        assertEquals(502, ((result as Result.Error).error as AppError.ApiError).code)
    }

    @Test
    fun `POST is attempted only once even on 5xx`() = runTest {
        var attempts = 0
        val engine = MockEngine {
            attempts++
            respond(
                content = "Server error",
                status = HttpStatusCode.InternalServerError,
                headers = headersOf(HttpHeaders.ContentType, "text/plain")
            )
        }
        val client = ApiClient(baseUrl = "http://test", engine = engine)

        val result = client.post<Probe, Probe>("/api/attendance/confirm", Probe())

        assertEquals(1, attempts)
        assertTrue(result is Result.Error)
    }
}

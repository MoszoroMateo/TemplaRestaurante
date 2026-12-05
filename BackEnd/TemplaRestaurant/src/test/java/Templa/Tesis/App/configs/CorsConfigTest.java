package Templa.Tesis.App.configs;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.cors.DefaultCorsProcessor;

import java.io.IOException;

import static org.junit.jupiter.api.Assertions.*;

class CorsConfigTest {

    @ParameterizedTest
    @ValueSource(strings = {"http://localhost:4200", "http://localhost:54150", "http://127.0.0.1:4300"})
    void permitsLocalLoginPreflight(String origin) throws IOException {
        MockHttpServletResponse response = preflight(origin);

        assertEquals(200, response.getStatus());
        assertEquals(origin, response.getHeader("Access-Control-Allow-Origin"));
        assertEquals("true", response.getHeader("Access-Control-Allow-Credentials"));
        assertTrue(response.getHeader("Access-Control-Allow-Methods").contains("POST"));
        assertTrue(response.getHeader("Access-Control-Allow-Headers").contains("Authorization"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"http://example.com:54150", "http://localhost.example.com:54150"})
    void rejectsUntrustedOrigins(String origin) throws IOException {
        MockHttpServletResponse response = preflight(origin);

        assertEquals(403, response.getStatus());
        assertNull(response.getHeader("Access-Control-Allow-Origin"));
    }

    private MockHttpServletResponse preflight(String origin) throws IOException {
        MockHttpServletRequest request = new MockHttpServletRequest("OPTIONS", "/api/auth/login");
        request.addHeader("Origin", origin);
        request.addHeader("Access-Control-Request-Method", "POST");
        request.addHeader("Access-Control-Request-Headers", "Content-Type, Authorization");
        MockHttpServletResponse response = new MockHttpServletResponse();
        new DefaultCorsProcessor().processRequest(
                new CorsConfig().corsConfigurationSource().getCorsConfiguration(request), request, response);
        return response;
    }
}

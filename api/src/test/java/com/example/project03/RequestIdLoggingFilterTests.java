package com.example.project03;

import static org.junit.jupiter.api.Assertions.*;

import ch.qos.logback.classic.Level;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import java.util.UUID;
import java.util.regex.Pattern;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class RequestIdLoggingFilterTests {
    private static final String LOGGER_NAME = RequestIdLoggingFilter.class.getName();
    private static final Pattern UUID_PATTERN = Pattern.compile(
            "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}");
    private final RequestIdLoggingFilter filter = new RequestIdLoggingFilter();
    private final Logger logger = (Logger) LoggerFactory.getLogger(LOGGER_NAME);
    private final ListAppender<ILoggingEvent> appender = new ListAppender<>();
    private Level previousLevel;

    @BeforeEach
    void captureRequestLogs() {
        previousLevel = logger.getLevel();
        logger.setLevel(Level.INFO);
        appender.start();
        logger.addAppender(appender);
        MDC.clear();
    }

    @AfterEach
    void stopCapturingRequestLogs() {
        logger.detachAppender(appender);
        appender.stop();
        logger.setLevel(previousLevel);
        MDC.clear();
    }

    @Test
    void logsSuppliedRenderRequestIdAndRequestDetailsWithoutQueryString() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/health");
        request.addHeader("Rndr-Id", "render-request-123");
        request.setQueryString("token=do-not-log");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, (req, res) -> ((MockHttpServletResponse) res).setStatus(202));

        String message = appender.list.getFirst().getFormattedMessage();
        assertTrue(message.contains("request_id=render-request-123"));
        assertTrue(message.contains("method=GET"));
        assertTrue(message.contains("path=/health"));
        assertTrue(message.contains("status=202"));
        assertTrue(message.contains("duration_ms="));
        assertFalse(message.contains("token=do-not-log"));
    }

    @Test
    void generatesAndLogsUuidWhenRenderRequestIdIsAbsent() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/health");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, (req, res) -> {});

        String message = appender.list.getFirst().getFormattedMessage();
        String loggedId = message.substring(message.indexOf("request_id=") + "request_id=".length());
        loggedId = loggedId.substring(0, loggedId.indexOf(' '));
        assertTrue(UUID_PATTERN.matcher(loggedId).matches());
        assertNotNull(UUID.fromString(loggedId));
    }

    @Test
    void clearsMdcBetweenRequestsSoAnIdCannotLeak() throws Exception {
        MockHttpServletRequest firstRequest = new MockHttpServletRequest("GET", "/first");
        firstRequest.addHeader("Rndr-Id", "first-request");
        filter.doFilter(firstRequest, new MockHttpServletResponse(), (req, res) ->
                assertEquals("first-request", MDC.get("requestId")));
        assertNull(MDC.get("requestId"));

        MockHttpServletRequest nextRequest = new MockHttpServletRequest("GET", "/next");
        filter.doFilter(nextRequest, new MockHttpServletResponse(), (req, res) -> {
            String requestId = MDC.get("requestId");
            assertNotNull(requestId);
            assertTrue(UUID_PATTERN.matcher(requestId).matches());
            assertNotEquals("first-request", requestId);
        });
        assertNull(MDC.get("requestId"));

        assertTrue(appender.list.get(0).getFormattedMessage().contains("request_id=first-request"));
        assertTrue(appender.list.get(1).getFormattedMessage().matches(".*request_id=" + UUID_PATTERN.pattern() + ".*"));
    }
}

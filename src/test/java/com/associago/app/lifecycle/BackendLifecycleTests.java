package com.associago.app.lifecycle;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.Optional;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** TRD-ARC-052 / TRD-ARC-053: ordered stop on request and when the desktop app disappears. */
class BackendLifecycleTests {

    @Test
    void exitClosesTheContextOnceAndEndsWithStatusZero() throws Exception {
        AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext();
        context.refresh();
        BackendExit exit = new BackendExit(context);
        CountDownLatch ended = new CountDownLatch(1);
        AtomicInteger status = new AtomicInteger(-1);
        exit.setTerminator(code -> {
            status.set(code);
            ended.countDown();
        });

        assertThat(exit.request("test", 0)).isTrue();
        assertThat(exit.request("again", 0)).isFalse();

        assertThat(ended.await(10, TimeUnit.SECONDS)).isTrue();
        assertThat(status.get()).isZero();
        assertThat(context.isActive()).isFalse();
        assertThat(exit.isRequested()).isTrue();
    }

    @Test
    void watchdogWithoutParentPidDoesNothing() {
        BackendExit exit = mock(BackendExit.class);
        new ParentProcessWatchdog(exit, 0).watch();
        verify(exit, never()).request(anyString(), anyLong());
    }

    @Test
    void watchdogStopsAtOnceWhenTheParentIsAlreadyGone() {
        BackendExit exit = mock(BackendExit.class);
        new ParentProcessWatchdog(exit, 999_999).watch(Optional.empty(), 999_999);
        verify(exit).request(contains("not running"), eq(0L));
    }

    @Test
    void watchdogStopsWhenTheParentExits() throws Exception {
        BackendExit exit = mock(BackendExit.class);
        Process parent = new ProcessBuilder("java", "-version").redirectErrorStream(true)
                .redirectOutput(ProcessBuilder.Redirect.DISCARD).start();
        try {
            new ParentProcessWatchdog(exit, parent.pid()).watch(Optional.of(parent.toHandle()), parent.pid());
        } finally {
            parent.waitFor(30, TimeUnit.SECONDS);
        }
        verify(exit, timeout(10_000)).request(anyString(), eq(0L));
    }

    @Test
    void watchdogKeepsRunningWhileTheParentLives() throws Exception {
        BackendExit exit = mock(BackendExit.class);
        // The test JVM's own parent (the Gradle worker daemon) outlives this test.
        ProcessHandle parent = ProcessHandle.current().parent().orElseThrow();
        new ParentProcessWatchdog(exit, parent.pid()).watch(Optional.of(parent), parent.pid());
        verify(exit, after(500).never()).request(anyString(), anyLong());
    }

    @Test
    void shutdownEndpointAcceptsAndStartsTheStopAfterTheReply() throws Exception {
        BackendExit exit = mock(BackendExit.class);
        when(exit.request(anyString(), anyLong())).thenReturn(true, false);
        MockMvc mvc = MockMvcBuilders.standaloneSetup(new DesktopLifecycleController(exit)).build();

        mvc.perform(post("/api/v1/system/shutdown"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.stopping").value(true))
                .andExpect(jsonPath("$.alreadyInProgress").value(false));
        mvc.perform(post("/api/v1/system/shutdown"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.alreadyInProgress").value(true));
        verify(exit, timeout(1000).times(2)).request(anyString(), eq(DesktopLifecycleController.REPLY_GRACE_MILLIS));
    }
}

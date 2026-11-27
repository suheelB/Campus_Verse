package com.campusverse.discussions.service;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Keeps the open discussion streams for each club in this application
 * instance. Messages remain in PostgreSQL; this hub only fans out new events.
 */
@Service
public class DiscussionStreamService {

    private static final long STREAM_TIMEOUT_MS = 30L * 60L * 1000L;

    private final Map<UUID, List<SseEmitter>> streams = new ConcurrentHashMap<>();

    public SseEmitter subscribe(UUID clubId) {
        SseEmitter emitter = new SseEmitter(STREAM_TIMEOUT_MS);
        streams.computeIfAbsent(clubId, key -> new CopyOnWriteArrayList<>()).add(emitter);

        Runnable cleanup = () -> remove(clubId, emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(error -> cleanup.run());

        try {
            emitter.send(SseEmitter.event().name("ready").data(Map.of("status", "connected"), MediaType.APPLICATION_JSON));
        } catch (IOException ex) {
            cleanup.run();
        }
        return emitter;
    }

    public void publish(UUID clubId, String eventName, Object payload) {
        List<SseEmitter> clubStreams = streams.get(clubId);
        if (clubStreams == null) {
            return;
        }
        for (SseEmitter emitter : clubStreams) {
            try {
                emitter.send(SseEmitter.event()
                        .name(eventName)
                        .data(payload, MediaType.APPLICATION_JSON));
            } catch (IOException | IllegalStateException ex) {
                remove(clubId, emitter);
            }
        }
    }

    private void remove(UUID clubId, SseEmitter emitter) {
        List<SseEmitter> clubStreams = streams.get(clubId);
        if (clubStreams == null) {
            return;
        }
        clubStreams.remove(emitter);
        if (clubStreams.isEmpty()) {
            streams.remove(clubId);
        }
    }
}

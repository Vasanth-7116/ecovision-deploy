package com.ecovision.domain.metrics;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.Exchange;
import org.springframework.amqp.rabbit.annotation.Queue;
import org.springframework.amqp.rabbit.annotation.QueueBinding;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class TelemetryConsumer {

    private final TelemetryController telemetryController;

    /**
     * Listens to the 'iot.telemetry' queue.
     * When the external IoT gateway pushes a message, this broadcasts it to all active frontend SSE clients.
     */
    @RabbitListener(bindings = @QueueBinding(
            value = @Queue(value = "iot.telemetry.queue", durable = "false", autoDelete = "true"),
            exchange = @Exchange(value = "iot.exchange", type = "topic"),
            key = "iot.telemetry"
    ))
    public void consumeTelemetry(String messageJson) {
        telemetryController.broadcastTelemetry(messageJson);
    }
}

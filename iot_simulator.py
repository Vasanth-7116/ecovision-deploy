import pika
import time
import json
import random
from datetime import datetime, timezone
import math

# Connect to RabbitMQ (assuming it's running via docker-compose on localhost:5672)
connection = pika.BlockingConnection(pika.ConnectionParameters(host='localhost', port=5672))
channel = connection.channel()

# Declare exchange
channel.exchange_declare(exchange='iot.exchange', exchange_type='topic')

print("🔌 EcoVision IoT Gateway Simulator connected to RabbitMQ.")
print("📡 Commencing realistic time-series telemetry broadcast...")

try:
    while True:
        now = datetime.now(timezone.utc)
        hour_of_day = now.hour + (now.minute / 60.0)
        
        # Sine wave: peaks around 14:00 (2 PM), dips around 02:00 (2 AM)
        time_factor = math.sin((hour_of_day - 8) * math.pi / 12.0)
        
        power_kw = 400.0 + (150.0 * time_factor) + (random.gauss(0, 1) * 10.0)
        water_lpm = 100.0 + (40.0 * time_factor) + (random.gauss(0, 1) * 5.0)
        hvac_pct = 55.0 + (25.0 * time_factor) + (random.gauss(0, 1) * 3.0)
        
        # Constrain bounds
        power_kw = max(100.0, power_kw)
        water_lpm = max(20.0, water_lpm)
        hvac_pct = max(10.0, min(100.0, hvac_pct))
        
        payload = {
            "timestamp": now.isoformat(),
            "powerKw": f"{power_kw:.2f}",
            "waterFlowLpm": f"{water_lpm:.2f}",
            "hvacLoadPct": f"{hvac_pct:.1f}",
            "activeSensors": 142
        }
        
        message = json.dumps(payload)
        
        channel.basic_publish(
            exchange='iot.exchange',
            routing_key='iot.telemetry',
            body=message
        )
        
        print(f"📤 Published: {message}")
        time.sleep(2)

except KeyboardInterrupt:
    print("\n🛑 Simulation stopped by user.")
finally:
    connection.close()

const mqtt = require('mqtt');
const History = require('../models/History');
const Status = require('../models/Status');

// MQTT Topics
const TOPICS = {
    distance: 'smarthome/sensor/distance',
    door: 'smarthome/status/door',
    fire: 'smarthome/alarm/fire',
    command: 'smarthome/command/door',
    mode: 'smarthome/settings/mode'
};

let client = null;

const connect = () => {
    const brokerUrl = `mqtt://${process.env.MQTT_BROKER}:${process.env.MQTT_PORT}`;

    client = mqtt.connect(brokerUrl, {
        clientId: 'smartdoor-server-' + Math.random().toString(16).substr(2, 8),
        clean: true,
        reconnectPeriod: 5000
    });

    client.on('connect', () => {
        console.log('MQTT Connected to broker');

        // Subscribe to all topics
        Object.values(TOPICS).forEach(topic => {
            client.subscribe(topic, (err) => {
                if (!err) {
                    console.log('Subscribed to:', topic);
                }
            });
        });
    });

    client.on('message', async (topic, message) => {
        const msg = message.toString();
        console.log('MQTT Message:', topic, '->', msg);

        try {
            // Update status in database based on topic
            if (topic === TOPICS.distance) {
                await Status.findOneAndUpdate(
                    { _id: 'current' },
                    { distance: parseInt(msg), lastUpdate: new Date() },
                    { upsert: true }
                );
            }
            else if (topic === TOPICS.door) {
                const doorStatus = msg === 'OPEN' ? 'OPEN' : 'CLOSED';
                await Status.findOneAndUpdate(
                    { _id: 'current' },
                    { door: doorStatus, lastUpdate: new Date() },
                    { upsert: true }
                );

                // Save to history
                const currentStatus = await Status.findById('current');
                await History.create({
                    action: doorStatus === 'OPEN' ? 'OPEN' : 'CLOSE',
                    mode: currentStatus?.mode || 'MANUAL',
                    triggeredBy: 'sensor'
                });
            }
            else if (topic === TOPICS.fire) {
                const isFire = msg === 'ON';
                await Status.findOneAndUpdate(
                    { _id: 'current' },
                    { fire: isFire, lastUpdate: new Date() },
                    { upsert: true }
                );

                if (isFire) {
                    await History.create({
                        action: 'FIRE_ALARM',
                        mode: 'AUTO',
                        triggeredBy: 'fire'
                    });
                }
            }
            else if (topic === TOPICS.mode) {
                await Status.findOneAndUpdate(
                    { _id: 'current' },
                    { mode: msg, lastUpdate: new Date() },
                    { upsert: true }
                );
            }
        } catch (error) {
            console.error('Error processing MQTT message:', error);
        }
    });

    client.on('error', (err) => {
        console.error('MQTT Error:', err);
    });

    client.on('offline', () => {
        console.log('MQTT Offline');
    });
};

const publish = (topic, message) => {
    if (client && client.connected) {
        client.publish(topic, message, (err) => {
            if (err) {
                console.error('MQTT Publish error:', err);
            } else {
                console.log('MQTT Published:', topic, '->', message);
            }
        });
    }
};

const sendCommand = (command) => {
    publish(TOPICS.command, command);
};

const setMode = (mode) => {
    publish(TOPICS.mode, mode);
};

module.exports = {
    connect,
    publish,
    sendCommand,
    setMode,
    TOPICS
};

import amqp from 'amqplib';
import logger from '../utils/logger.js';


let conection=null;
let channel=null;

const EXCHANGE_NAME='facebook_events';

export async function connectToRabbbitMQ()
{
    try {
        conection=await amqp.connect(process.env.RABBITMQ_URL);
        channel=await conection.createChannel();

        await channel.assertExchange(EXCHANGE_NAME,'topic',{durable:false})
        logger.info(`Connected to rabbitMQ `);
        return channel;

    } catch (error) {
        logger.error(`Error while connecting the rabbitMQ`,error);
    }
}


export async function publishEvent(routingKey,message) {
    if(!channel)
    {
        await connectToRabbbitMQ();

    }
    channel.publish(EXCHANGE_NAME,routingKey,Buffer.from(JSON.stringify(message)));
    logger.info(`Event published :${routingKey} `)

}

export async function consumeEvent(routingKey, callback) {
    if (!channel) {
        await connectToRabbbitMQ();
    }

    const { queue } = await channel.assertQueue("",{exclusive:true}); 
    await channel.bindQueue(queue, EXCHANGE_NAME, routingKey);
    channel.consume(queue, async (msg) => {
        if (msg !== null) {
            const eventData = JSON.parse(msg.content.toString());
            logger.info(`Received event: ${routingKey} with data: ${JSON.stringify(eventData)}`);
            await callback(eventData);
            channel.ack(msg);
        } else {
            logger.warn(`Received null message for routing key: ${routingKey}`);
        }
    });
    logger.info(`Subscribed to  events on routing key: ${routingKey}`);
}
   
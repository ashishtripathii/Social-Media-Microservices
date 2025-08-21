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
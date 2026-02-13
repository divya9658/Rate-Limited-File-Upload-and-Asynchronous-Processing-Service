const amqp = require('amqplib');
const mysql = require('mysql2/promise');

const dbConfig = {
  host: 'mysql_db',
  user: 'root',
  password: 'root_password',
  database: 'file_service_db'
};

async function startWorker() {
  try {
    // 1. Connect to RabbitMQ
    const mqConnection = await amqp.connect('amqp://rabbitmq');
    const channel = await mqConnection.createChannel();
    const queue = 'file_tasks';

    await channel.assertQueue(queue, { durable: true });
    
    // Process only one message at a time
    channel.prefetch(1);

    console.log(" [*] Waiting for messages in %s. To exit press CTRL+C", queue);

    channel.consume(queue, async (msg) => {
      if (msg !== null) {
        const content = JSON.parse(msg.content.toString());
        const { file_id } = content;

        console.log(` [x] Processing file: ${file_id}`);

        const connection = await mysql.createConnection(dbConfig);

        try {
          // Update status to 'processing'
          await connection.execute(
            'UPDATE files SET processing_status = "processing", processing_start_time = NOW() WHERE id = ?',
            [file_id]
          );

          // Simulate heavy processing (7 seconds)
          await new Promise(resolve => setTimeout(resolve, 7000));

          // Update status to 'completed'
          await connection.execute(
            'UPDATE files SET processing_status = "completed", processing_end_time = NOW() WHERE id = ?',
            [file_id]
          );

          console.log(` [✓] Finished file: ${file_id}`);
          channel.ack(msg); // Acknowledge message is done
        } catch (err) {
          console.error("Processing error:", err);
          // Update status to 'failed'
          await connection.execute(
            'UPDATE files SET processing_status = "failed" WHERE id = ?',
            [file_id]
          );
          channel.nack(msg, false, false); // Reject message
        } finally {
          await connection.end();
        }
      }
    });
  } catch (error) {
    console.error("Worker connection error:", error);
    setTimeout(startWorker, 5000); // Retry connection
  }
}

startWorker();
import http from 'http';
import { exec } from 'child_process';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.DEPLOY_PORT || 3000;
const SECRET = process.env.DEPLOY_SECRET;

if (!SECRET) {
  console.error('❌ DEPLOY_SECRET missing in .env. Deployment listener disabled.');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/webhook') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    
    req.on('end', () => {
      // Verify GitHub Signature
      const signature = req.headers['x-hub-signature-256'] as string;
      const hmac = crypto.createHmac('sha256', SECRET);
      const digest = 'sha256=' + hmac.update(body).digest('hex');

      if (signature !== digest) {
        console.warn('⚠️  Invalid signature received.');
        res.statusCode = 401;
        return res.end('Unauthorized');
      }

      console.log('🔄 Webhook received! Running deploy.sh...');
      
      exec('bash deploy.sh', (err, stdout, stderr) => {
        if (err) {
          console.error('❌ Deployment failed:', stderr);
          return;
        }
        console.log('✅ Deployment output:', stdout);
      });

      res.statusCode = 200;
      res.end('Deployment triggered');
    });
  } else {
    res.statusCode = 404;
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`📡 Deployment listener active on port ${PORT}`);
});

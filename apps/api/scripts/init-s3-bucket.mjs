import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

import {
    CreateBucketCommand,
    ListBucketsCommand,
    S3Client,
} from '@aws-sdk/client-s3';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const apiRoot = join(scriptDir, '..');

function loadDotenv(filePath) {
    if (!existsSync(filePath)) return;
    for (const line of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq === -1) continue;
        const key = trimmed.slice(0, eq).trim();
        let value = trimmed.slice(eq + 1).trim();
        if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
        ) {
            value = value.slice(1, -1);
        }
        if (process.env[key] === undefined) {
            process.env[key] = value;
        }
    }
}

loadDotenv(join(apiRoot, '.env'));

const endpoint = process.env.AWS_ENDPOINT_URL || 'http://localhost:4566';
const bucket = process.env.AWS_S3_BUCKET || 'memorinha_bkt';
const region = process.env.AWS_REGION || 'us-east-1';
const accessKeyId = process.env.AWS_ACCESS_KEY_ID || 'test';
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY || 'test';
const forcePathStyle = process.env.AWS_FORCE_PATH_STYLE !== 'false';

const client = new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle,
});

async function waitForS3() {
    console.log(`Waiting for S3 at ${endpoint}...`);
    for (; ;) {
        try {
            await client.send(new ListBucketsCommand({}));
            return;
        } catch {
            await sleep(1000);
        }
    }
}

async function ensureBucket() {
    try {
        await client.send(new CreateBucketCommand({ Bucket: bucket }));
        console.log(`Created bucket s3://${bucket}`);
    } catch (err) {
        const name = err?.name ?? '';
        const code = err?.Code ?? err?.code ?? '';
        if (
            name === 'BucketAlreadyOwnedByYou' ||
            name === 'BucketAlreadyExists' ||
            code === 'BucketAlreadyOwnedByYou' ||
            code === 'BucketAlreadyExists'
        ) {
            console.log(`Bucket s3://${bucket} already exists`);
        } else {
            throw err;
        }
    }
}

async function listBuckets() {
    const { Buckets = [] } = await client.send(new ListBucketsCommand({}));
    for (const b of Buckets) {
        console.log(`  ${b.Name}${b.CreationDate ? ` (${b.CreationDate.toISOString()})` : ''}`);
    }
}

async function main() {
    await waitForS3();
    console.log(`Ensuring bucket s3://${bucket}...`);
    await ensureBucket();
    console.log('Buckets:');
    await listBuckets();
}

main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
});
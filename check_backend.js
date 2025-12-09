const http = require('http');

const BASE_URL = 'http://localhost:8000/api/parameters/';

function request(method, path, data = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 8000,
            path: '/api/parameters/' + path,
            method: method,
            headers: {
                'Content-Type': 'application/json',
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    resolve(JSON.parse(body));
                } else {
                    reject({ status: res.statusCode, body: body });
                }
            });
        });

        req.on('error', (e) => reject(e));

        if (data) {
            req.write(JSON.stringify(data));
        }
        req.end();
    });
}

async function run() {
    console.log("--- Checking existing configs ---");
    try {
        const existing = await request('GET', 'page_configs/');
        console.log("GET Success:", existing);

        console.log("--- Updating existing configs ---");
        const updateData = {
            key: 'page_configs',
            value: [{ id: 'script-test', title: 'Script Test Page Updated', components: [] }],
            description: 'Updated by script'
        };
        const updated = await request('PUT', 'page_configs/', updateData);
        console.log("PUT Success:", updated);

    } catch (error) {
        if (error.status === 404) {
            console.log("GET Failed: 404 Not Found");
            console.log("--- Creating new configs ---");
            const createData = {
                key: 'page_configs',
                value: [{ id: 'script-test', title: 'Script Test Page', components: [] }],
                description: 'Created by script'
            };
            try {
                const created = await request('POST', '', createData);
                console.log("POST Success:", created);
            } catch (postError) {
                console.log("POST Failed:", postError);
            }
        } else {
            console.log("Error:", error);
        }
    }

    console.log("--- Verifying changes ---");
    try {
        const final = await request('GET', 'page_configs/');
        console.log("Final GET Success:", final);
    } catch (error) {
        console.log("Final GET Failed:", error);
    }
}

run();

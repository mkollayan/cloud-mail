import { errorDetails } from '../error/error-details';
import { Hono } from 'hono';
const app = new Hono();

import result from '../model/result';
import { cors } from 'hono/cors';

app.use('*', cors());

app.onError((err, c) => {
	if (err.name === 'BizError') {
		console.log({
			message: err.message,
			method: c.req.method,
			path: c.req.routePath
		});
	} else {
		const details = errorDetails(err);
		console.error({
			...details,
			method: c.req.method,
			path: c.req.routePath
		});

		// Drizzle 外层消息包含 SQL 和参数，前端只显示脱敏后的第一层原因。
		if (details.name === 'DrizzleQueryError' || /^Failed query:/i.test(details.message)) {
			const cause = details.cause?.trim();
			const message = cause && !/^Failed query:/i.test(cause)
				? cause
				: 'Database operation failed. Please try again later.';
			return c.json(result.fail(message, err.code));
		}
	}

	if (err.message === `Cannot read properties of undefined (reading 'get')`) {
		return c.json(result.fail('KV veritabanı bağlı değil / KV database not bound',502));
	}

	if (err.message === `Cannot read properties of undefined (reading 'put')`) {
		return c.json(result.fail('KV veritabanı bağlı değil / KV database not bound',502));
	}

	if (err.message === `Cannot read properties of undefined (reading 'prepare')`) {
		return c.json(result.fail('D1 veritabanı bağlı değil / D1 database not bound',502));
	}

	if (err.message?.includes('D1_ERROR: no such column')) {
		return c.json(result.fail('Veritabanını dokümana göre güncelleyin / Please update the database as documented',502));
	}

	return c.json(result.fail(err.message, err.code));
});

export default app;


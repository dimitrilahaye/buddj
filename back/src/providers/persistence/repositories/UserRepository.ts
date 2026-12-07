import {Client} from "pg";

export type User = {
    id?: number;
    googleId: string;
    name: string;
    email: string;
    sessionVersion?: number;
}

type UserProps = {
    user: User;
}

export default class UserRepository {
    dbClient: Client;

    constructor(dbClient: Client) {
        this.dbClient = dbClient;
    }

    async save({user}: UserProps) {
        await this.dbClient.query(`
            INSERT INTO users(google_id, name, email)
            SELECT $1::varchar, $2::varchar, $3::varchar
            WHERE
            NOT EXISTS (
                SELECT google_id FROM users WHERE google_id = $1::varchar
            );
        `, [user.googleId, user.name, user.email]);
    }

    async get(googleId: string): Promise<User|null> {
        const {rows} = await this.dbClient.query('SELECT * FROM users WHERE google_id = $1', [googleId])
        const userDao = rows[0];
        if (!userDao) {
            return null;
        }
        return {
            ...userDao,
            googleId: userDao["google_id"],
            sessionVersion: userDao["session_version"],
        }
    }

    async incrementSessionVersion(googleId: string): Promise<void> {
        await this.dbClient.query(
            'UPDATE users SET session_version = session_version + 1 WHERE google_id = $1',
            [googleId]
        );
    }
}

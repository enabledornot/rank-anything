import { Router } from 'express';
import { UserModel } from '../models/user';
import { randomInt } from 'node:crypto';

const router = Router();

router.get('/', (_request, response) => {
  response.send('Welcome to Auth');
});

const guestName = () => `guest${randomInt(100000,1000000)}`

router.get('/me', async (request, response) => {
    const userId = request.session.userId;
    if (!userId) {
        const guest = await UserModel.create({ username: guestName() });
        request.session.userId = guest.id;
        return response.json({
            authenticated: true,
            user: {
                id: guest.id,
                username: guest.username ?? null,
                newUser: true
            }
        });
    }

    const user = await UserModel.findById(userId).select('username');

    if (!user) {
                const guest = await UserModel.create({ username: guestName() });
        request.session.userId = guest.id;
        return response.json({
            authenticated: true,
            user: {
                id: guest.id,
                username: guest.username ?? null,
                newUser: true
            }
        });
    }

    return response.json({
        authenticated: true,
        user: {
            id: user.id,
            username: user.username ?? null,
            newUser: false
        }
    });
});

router.patch('/me', async (request, response) => {
    const userId = request.session.userId;
    if (!userId) {
        return response.status(401).json({ error: 'Not Signed In' });
    }

    const { username } = request.body;
    const updates: Record<string, unknown> = {};

    if (username !== undefined) {
        const name = String(username).trim();
        if (!name) {
            return response.status(400).json({ error: 'Username cannot be empty' });
        }
        if (/\s/.test(name)) {
            return response.status(400).json({ error: 'Username cannot contain spaces' });
        }
        updates.username = name;
    }

    if (Object.keys(updates).length === 0) {
        return response.status(400).json({ error: 'No fields specified' });
    }

    try {
        const newUser = await UserModel.findOneAndUpdate(
            { _id: userId },
            { $set: updates },
            { new: true, runValidators: true },
        );

        if (!newUser) {
            return response.status(404).json({ error: 'User Not Found' });
        }

        return response.json({ success: true, newUser });
    } catch (err: any) {
        // 11000 is MongoDB's duplicate key error from the unique index on username
        if (err?.code === 11000) {
            return response.status(409).json({ error: 'Username already taken' });
        }
        throw err;
    }
})

router.post('/logout', (request, response) => {
    request.session.destroy((err) => {
        if(err) {
            return response.status(500).json({error: "error"});
        }
        response.clearCookie('rank.sid');
        response.json({success: true});
    })
})

export default router;

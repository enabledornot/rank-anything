import { Router } from 'express';
import { UserModel } from '../models/user';

const router = Router();

router.get('/', (_request, response) => {
  response.send('Welcome to Auth');
});

router.get('/me', async (request, response) => {
    const userId = request.session.userId;
    if (!userId) {
        const guest = await UserModel.create({ isAnonymous: true });
        request.session.userId = guest.id;
        return response.json({
            authenticated: true,
            user: {
                id: guest.id,
                username: guest.username ?? null,
                isAnonymous: guest.isAnonymous,
                newUser: true
            }
        });
    }

    const user = await UserModel.findById(userId).select('username isAnonymous');

    if (!user) {
                const guest = await UserModel.create({ isAnonymous: true });
        request.session.userId = guest.id;
        return response.json({
            authenticated: true,
            user: {
                id: guest.id,
                username: guest.username ?? null,
                isAnonymous: guest.isAnonymous,
                newUser: true
            }
        });
    }

    return response.json({
        authenticated: true,
        user: {
            id: user.id,
            username: user.username ?? null,
            isAnonymous: user.isAnonymous,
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
    if (username !== undefined) updates.username = username;
    
    if (Object.keys(updates).length === 0) {
        return response.status(400).json({ error: 'No fields specified' });
    }
    
    const newUser = await UserModel.findOneAndUpdate(
        { _id: userId},
        { $set: updates },
        { new: true, runValidators: true },
    );
    
    if (!newUser) {
        return response.status(404).json({ error: 'User Not Found' });
    }
    
    return response.json({ newUser });
})

export default router;

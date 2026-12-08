import { Router } from 'express';
import { ListModel, canAccess } from '../models/list';
import { RankingModel } from '../models/ranking';
import { UserModel } from '../models/user';
import { getSorted } from './ranking';
import { Types } from 'mongoose';

const router = Router();

router.get('/', (_request, response) => {
  response.send('Welcome to Auth');
});

router.get('/user', async (request, response) => {
    const userId = request.session.userId;
    if (!userId) {
        return response.status(401).json({ error: 'Not Signed In' });
    }
    const lists = await ListModel.find({ creatorId: userId }).sort({ updatedAt: -1 });
    return response.json({ lists })
});

router.post('/', async (request, response) => {
    const userId = request.session.userId;
    if (!userId) {
        return response.status(401).json({ error: 'Not Signed In' });
    }
    const list = await ListModel.create({
        creatorId: userId,
        title: 'Untitled list',
        description: '',
        items: [],
    });
    return response.status(201).json({ list });
});

router.get('/public', async (request, response) => {
    const userId = request.session.userId;
    if (!userId) {
        return response.status(401).json({ error: 'Not Signed In' });
    }

    const lists = await ListModel.find({ isPublic: true, 'items.1': { $exists: true } }).populate('creatorId', 'username');

    return response.json({
        lists: lists.map((list) => ({
            _id: list._id,
            title: list.title,
            description: list.description,
            itemCount: list.items.length,
            creatorUsername:
                (list.creatorId as unknown as { username?: string } | null)?.username ?? 'Anon',
        })),
    });
});

router.get('/:listId', async (request, response) => {
    const userId = request.session.userId;
    if (!userId) {
        return response.status(401).json({ error: 'Not Signed In' });
    }

    const { listId } = request.params;

    if (!Types.ObjectId.isValid(listId)) {
        return response.status(400).json({ error: 'Invalid list ID' });
    }

    const list = await ListModel.findById(listId);

    if (!list || !canAccess(list, userId)) {
        return response.status(404).json({ error: 'List not found' });
    }

    const includeRanking = request.query.include === 'ranking';
    if(!includeRanking) {
        return response.json({
            list: list
        })
    }
    const ranking = await RankingModel.find({listId: listId});
    const hasRanking = ranking.some((r) => r.userId.equals(userId));

    let rankings = [];
    let yourRanking = undefined;
    const items = list.items.map((i) => i._id).filter((id) => id !== undefined);
    for( let rank of ranking) {
        const user = await UserModel.findOne({_id: rank.userId});
        if (!user) {
            continue;
        }
        const theRanking = getSorted(items,rank.previousComparisons);
        if(!theRanking) {
            continue;
        }
        if (rank.userId.equals(userId)) {
            yourRanking = {
                rankerId: rank.userId,
                rankerUsername: user.username ?? 'Anon',
                rankedItems: theRanking
            }
        }
        else {
            rankings.push({
                rankerId: rank.userId,
                rankerUsername: user.username ?? 'Anon',
                rankedItems: theRanking
            })
        }

    }
    if(ranking.length === 0) {
        return response.json({
            list: list,
            hasRanking: hasRanking,
        })
    }
    return response.json({
        list: list,
        rankings: rankings,
        yourRanking: yourRanking,
        hasRanking: hasRanking,
    });
});

router.patch('/:listId', async (request, response) => {
    const userId = request.session.userId;
    if (!userId) {
        return response.status(401).json({ error: 'Not Signed In' });
    }

    const { listId } = request.params;

    if (!Types.ObjectId.isValid(listId)) {
        return response.status(400).json({ error: 'Invalid list ID' });
    }

    const { title, description, items, isPublic } = request.body;

    const updates: Record<string, unknown> = {};

    if (title !== undefined) {
        if (!String(title).trim()) {
            return response.status(400).json({ error: 'Title cannot be empty' });
        }
        updates.title = title;
    }
    if (description !== undefined) updates.description = description;
    
    if (items !== undefined) {
        if (!Array.isArray(items)) {
            return response.status(400).json({ error: 'Items must be a list' });
        }
        const keys = items.map((i: any) => String(i?.text ?? '').trim().toLowerCase());
        if (new Set(keys).size !== keys.length) {
            return response.status(400).json({ error: 'List items must be unique' });
        }
        updates.items = items;
    }

    if (isPublic !== undefined) updates.isPublic = Boolean(isPublic);

    if (Object.keys(updates).length === 0) {
        return response.status(400).json({ error: 'No fields specified' });
    }

    // a public list needs at least 2 items, so combine the request with what is stored
    const existing = await ListModel.findOne({ _id: listId, creatorId: userId });
    if (!existing) {
        return response.status(404).json({ error: 'List not found' });
    }
    const finalIsPublic = isPublic !== undefined ? Boolean(isPublic) : existing.isPublic;
    const finalItemCount = items !== undefined ? items.length : existing.items.length;
    if (finalIsPublic && finalItemCount < 2) {
        return response.status(400).json({ error: 'A public list needs at least 2 items' });
    }

    const list = await ListModel.findOneAndUpdate(
        { _id: listId, creatorId: userId },
        { $set: updates },
        { new: true, runValidators: true },
    );

    if (!list) {
        return response.status(404).json({ error: 'List not found' });
    }

    return response.json({ list });
})

router.delete('/:listId', async (request, response) => {
        const userId = request.session.userId;
    if (!userId) {
        return response.status(401).json({ error: 'Not Signed In' });
    }

    const { listId } = request.params;

    if (!Types.ObjectId.isValid(listId)) {
        return response.status(400).json({ error: 'Invalid list ID' });
    }

    const list = await ListModel.findOneAndDelete(
        { _id: listId, creatorId: userId }
    );

    if (!list) {
        return response.status(404).json({ error: 'list not found' });
    }
    return response.json({ list });
})

export default router;

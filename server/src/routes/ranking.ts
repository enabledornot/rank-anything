import { Types } from 'mongoose';
import { Comparison, Ranking, RankingModel } from '../models/ranking';
import { ListModel, canAccess } from '../models/list';
import { Router } from 'express';
import { request } from 'node:http';

function buildBeats(items: Types.ObjectId[], answers: Comparison[]): boolean[][] {
    const n = items.length;
    const idx = new Map(items.map((id, i) => [String(id), i]));
// creates n x n matrix
    const beats = Array.from({length: n}, () => Array(n).fill(false));

    for (const answer of answers) {
        const l = idx.get(String(answer.larger));
        const s = idx.get(String(answer.smaller));
        // skip previously deleted items
        if (l !== undefined && s !== undefined) {
            beats[l][s] = true;
        }
    }

    for( let k = 0; k < n; k++) {
        for (let a = 0; a < n; a++) {
            if (beats[a][k]) {
                for (let b = 0; b < n; b++) {
                    if (beats[k][b]) {
                        beats[a][b] = true;
                    }
                }
            }
        }
    }
    return beats;
}

function lossMysteryEstimate(beats: boolean[][]): {win: number[]; loss: number[]; mystery: number[]; estimate: number[]} {
    const n = beats.length;
    const win = Array(n).fill(0);
    const loss = Array(n).fill(0);

    for(let a = 0; a < n; a++) {
        for(let b = 0; b < n; b++) {
            if(beats[a][b]) {
                win[a] += 1;
                loss[b] += 1;
            }
        }
    }
    const mystery = loss.map((x, i) => (n-1) - loss[i] - win[i]);
    const estimate = win.map((w, i) => (w + (n - 1 - loss[i])) / 2);
    return {
        win: win,
        loss: loss,
        mystery: mystery,
        estimate: estimate,
    }
}

export function getSorted(items: Types.ObjectId[], answers: Comparison[]) {
    const n = items.length;
    const beats = buildBeats(items, answers);
    const {win, loss, mystery, estimate} = lossMysteryEstimate(beats);

    // Check if all items are not unknown
    if (mystery.every(u => u === 0)) {
        // when all items are sorted you can sort by number of wins
        const order = items.map((id, i) => ({id, wins: win[i]})).sort((x,y) => y.wins - x.wins).map(x => x.id);
        return order;
    }
    return;
}

function nextQuestion(items: Types.ObjectId[], answers: Comparison[]) {
    const n = items.length;
    const beats = buildBeats(items, answers);
    const {win, loss, mystery, estimate} = lossMysteryEstimate(beats);

    // Check if all items are not unknown
    if (mystery.every(u => u === 0)) {
        // when all items are sorted you can sort by number of wins
        const order = items.map((id, i) => ({id, wins: win[i]})).sort((x,y) => y.wins - x.wins).map(x => x.id);
        return {done: true as const, order};
    }

    const uncertain = items.map((x, i) => i).filter(i => mystery[i] > 0);
    const a = uncertain.reduce((best, i) => (mystery[i] > mystery[best] ? i : best));
    // finds most similar b
    let b = -1;
    for (let j = 0; j < n; j++) {
        // skip if comparison already known
        if( j === a || beats[a][j] || beats[j][a]) {
            continue;
        }
        // find approx rank difference
        if (b === -1 || Math.abs(estimate[j] - estimate[a]) < Math.abs(estimate[b] - estimate[a])) {
            b = j;
        }
    }
    return {
        done: false as const,
        pair: [items[a], items[b]]
    }
}

// express routes

const router = Router();

async function handleNext(request: any, response: any, operation?: Function) {
    const userId = request.session.userId;
    if (!userId) {
        return response.status(401).json({ error: 'Not Signed In' });
    }
    const { listId } = request.params;
    if (!Types.ObjectId.isValid(listId)) {
        return response.status(400).json({error: 'Invalid list ID'});
    }
    const toRankList = await ListModel.findById(listId);
    if (!toRankList || !canAccess(toRankList, userId)) {
        return response.status(404).json({ error: "Invalid list ID" });
    }
    let ranking = await RankingModel.findOne({listId, userId});
    if (!ranking) {
        ranking = await RankingModel.create({listId, userId});
    }
    if (operation) {
        const error = operation(ranking);
        if (error) {
            return response.status(400).json({error: error});
        }
    }
    const items = toRankList.items.map((i) => i._id).filter((id): id is Types.ObjectId => id !== undefined);
    const question = nextQuestion(items, ranking.previousComparisons);
    ranking.pending = question.done ? undefined : question.pair as [Types.ObjectId, Types.ObjectId];
    await ranking.save();
    const textOf = new Map(toRankList.items.map((i) => [String(i._id), i.text]));
    const withText = (id: Types.ObjectId) => ({id, text: textOf.get(String(id))});
    if (question.done) {
        return response.json({
            done: true,
            order: question.order.map(withText)
        });
    }
    return response.json({
        done: false,
        pair: question.pair.map(withText)
    });
}

router.get('/:listId', async (request, response) => {
    return handleNext(request, response);

})

router.post('/:listId', async (request, response) => {
    return handleNext(request, response, (ranking: Ranking) => {
        const winner = String(request.body.winner);
        const pending: string[] | undefined = ranking.pending?.map(String);
        if (!pending || !pending.includes(winner)) {
            return 'Winner not in pending';
        }
        const loser = pending.find((id) => id !== winner);
        if (!loser) {
            return 'Invalid state';
        }
        ranking.previousComparisons.push({larger: new Types.ObjectId(winner), smaller: new Types.ObjectId(loser)});
    });
})

router.delete('/:listId', async (request, response) => {
    const userId = request.session.userId;
    if (!userId) {
        return response.status(401).json({ error: 'Not Signed In' });
    }
    const { listId } = request.params;
    if (!Types.ObjectId.isValid(listId)) {
        return response.status(400).json({error: 'Invalid list ID'});
    }
    const toRankList = await ListModel.findById(listId);
    if (!toRankList || !canAccess(toRankList, userId)) {
        return response.status(404).json({ error: "Invalid list ID" });
    }
    let result = await RankingModel.deleteOne({listId, userId});
    if (result.deletedCount === 0) {
        return response.status(404).json({error: "No ranking present"});
    }
    return response.json({
        success: true
    })
})

export default router;
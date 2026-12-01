import { model, Schema, Types } from 'mongoose';

export interface Comparison {
    larger: Types.ObjectId,
    smaller: Types.ObjectId
}

export interface Ranking {
    userId: Types.ObjectId;
    listId: Types.ObjectId;
    previousComparisons: Comparison[];
    pending?: [Types.ObjectId, Types.ObjectId];
}

const RankingSchema = new Schema<Ranking>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        listId: {
            type: Schema.Types.ObjectId,
            ref: 'List',
            required: true
        },
        previousComparisons: {
            type: [{
                _id: false,
                larger: {type: Schema.Types.ObjectId, required: true},
                smaller: {type: Schema.Types.ObjectId, required: true}
            }],
            default: []
        },
        pending: {type: [Schema.Types.ObjectId], default: undefined}
    }
)

// prevents duplicate rankings
RankingSchema.index({userId: 1, listId: 1}, {unique: true})

export const RankingModel = model<Ranking>('Ranking', RankingSchema);
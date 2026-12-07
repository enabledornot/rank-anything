import { model, Schema, Types } from 'mongoose';

interface List {
    creatorId: Types.ObjectId;
    title: string;
    description: string;
    isPublic: boolean;
    items: { text: string, _id?: Types.ObjectId}[];
}

const listSchema = new Schema<List>(
    {
        creatorId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        title: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            trim: true,
            default: ""
        },
        isPublic: {
            type: Boolean,
            default: false,
        },
        items: {
            type: [
                {
                    text: {type: String, required: true, trim: true}
                }
            ],
            default: [],
        },
    },
    { timestamps: true},
);

export const ListModel = model<List>('List', listSchema);

// true if the user created the list or the list is public
export function canAccess(list: { isPublic: boolean; creatorId: Types.ObjectId }, userId: string) {
    return list.isPublic || list.creatorId.equals(userId);
}
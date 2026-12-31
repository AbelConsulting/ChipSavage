const {
    DeleteCommand,
    DynamoDBDocumentClient,
    GetCommand,
    PutCommand,
    UpdateCommand
} = require('@aws-sdk/lib-dynamodb');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
    ApiGatewayManagementApiClient,
    PostToConnectionCommand
} = require('@aws-sdk/client-apigatewaymanagementapi');
const { createRelayHandler } = require('./relay');

const documentClient = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const tableName = process.env.CONTROLLER_TABLE_NAME;
let managementClient;
let managementEndpoint;

const isConditionalCheck = (error) => error && error.name === 'ConditionalCheckFailedException';

const db = {
    async createRoom(room) {
        try {
            await documentClient.send(new PutCommand({
                TableName: tableName,
                Item: { PK: `ROOM#${room.Code}`, ...room },
                ConditionExpression: 'attribute_not_exists(PK)'
            }));
            return true;
        } catch (error) {
            if (isConditionalCheck(error)) return false;
            throw error;
        }
    },
    async getRoom(code) {
        const result = await documentClient.send(new GetCommand({
            TableName: tableName,
            Key: { PK: `ROOM#${code}` }
        }));
        return result.Item || null;
    },
    async claimController(code, connectionId, nowSeconds) {
        try {
            await documentClient.send(new UpdateCommand({
                TableName: tableName,
                Key: { PK: `ROOM#${code}` },
                UpdateExpression: 'SET ControllerConnectionId = :connectionId',
                ConditionExpression: 'attribute_exists(PK) AND ExpiresAt > :now AND attribute_not_exists(ControllerConnectionId)',
                ExpressionAttributeValues: { ':connectionId': connectionId, ':now': nowSeconds }
            }));
            return true;
        } catch (error) {
            if (isConditionalCheck(error)) return false;
            throw error;
        }
    },
    async releaseController(code, connectionId) {
        try {
            await documentClient.send(new UpdateCommand({
                TableName: tableName,
                Key: { PK: `ROOM#${code}` },
                UpdateExpression: 'REMOVE ControllerConnectionId',
                ConditionExpression: 'ControllerConnectionId = :connectionId',
                ExpressionAttributeValues: { ':connectionId': connectionId }
            }));
            return true;
        } catch (error) {
            if (isConditionalCheck(error)) return false;
            throw error;
        }
    },
    async deleteRoom(code) {
        await documentClient.send(new DeleteCommand({
            TableName: tableName,
            Key: { PK: `ROOM#${code}` }
        }));
    },
    async setConnection(connectionId, connection) {
        await documentClient.send(new PutCommand({
            TableName: tableName,
            Item: { PK: `CONNECTION#${connectionId}`, ...connection }
        }));
    },
    async getConnection(connectionId) {
        const result = await documentClient.send(new GetCommand({
            TableName: tableName,
            Key: { PK: `CONNECTION#${connectionId}` }
        }));
        return result.Item || null;
    },
    async deleteConnection(connectionId) {
        await documentClient.send(new DeleteCommand({
            TableName: tableName,
            Key: { PK: `CONNECTION#${connectionId}` }
        }));
    }
};

const sendToConnection = async (connectionId, message, context) => {
    if (!context) throw new Error('WebSocket request context is unavailable.');
    const endpoint = `https://${context.domainName}/${context.stage}`;
    if (!managementClient || managementEndpoint !== endpoint) {
        managementEndpoint = endpoint;
        managementClient = new ApiGatewayManagementApiClient({ endpoint });
    }
    await managementClient.send(new PostToConnectionCommand({
        ConnectionId: connectionId,
        Data: Buffer.from(JSON.stringify(message))
    }));
};

const relay = createRelayHandler({ db, sendToConnection });

exports.handler = async (event) => {
    return relay(event);
};

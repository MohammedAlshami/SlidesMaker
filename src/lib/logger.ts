import { NextRequest, NextResponse } from 'next/server';
import connectDB from './mongodb';
import RequestLog from '@/models/RequestLog';
import { getAuthenticatedUser } from './auth-server';

export interface LogData {
  userEmail?: string;
  endpoint: string;
  method: string;
  payload?: any;
  response?: any;
  statusCode: number;
  userAgent?: string;
  ipAddress?: string;
  sessionId?: string;
  error?: string;
  startTime: number;
  progressSteps?: any[]; // Add progress steps tracking
}

export class RequestLogger {
  private logData: LogData;

  constructor(req: NextRequest, endpoint: string) {
    this.logData = {
      endpoint,
      method: req.method || 'GET',
      userAgent: req.headers.get('user-agent') || undefined,
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
      statusCode: 200,
      startTime: Date.now(),
    };
  }

  async setUser(req: NextRequest) {
    try {
      const user = await getAuthenticatedUser(req);
      if (user) {
        this.logData.userEmail = user.email;
      }
    } catch (error) {
      // User not authenticated, continue without user info
    }
  }

  setUserEmail(userEmail: string) {
    this.logData.userEmail = userEmail;
  }

  setPayload(payload: any) {
    this.logData.payload = payload;
    
    // Extract sessionId from payload if available
    if (payload?.sessionId) {
      this.logData.sessionId = payload.sessionId;
    }
  }

  setResponse(response: any, statusCode: number = 200) {
    this.logData.response = response;
    this.logData.statusCode = statusCode;
    
    // If this is a progress update, track it
    if (response && response.step) {
      if (!this.logData.progressSteps) {
        this.logData.progressSteps = [];
      }
      this.logData.progressSteps.push({
        step: response.step,
        progress: response.progress,
        timestamp: Date.now()
      });
    }
  }

  setError(error: string, statusCode: number = 500) {
    this.logData.error = error;
    this.logData.statusCode = statusCode;
  }

  async save() {
    try {
      await connectDB();
      
      const duration = Date.now() - this.logData.startTime;
      
      // Ensure userEmail is set
      if (!this.logData.userEmail) {
        this.logData.userEmail = 'anonymous';
      }
      
      const logEntry = new RequestLog({
        ...this.logData,
        duration,
        timestamp: new Date(),
      });

      await logEntry.save();
      
      // Also log to console for immediate debugging
      console.log(`📊 [${this.logData.method}] ${this.logData.endpoint} | ${this.logData.statusCode} | ${duration}ms | ${this.logData.userEmail || 'anonymous'}`);
      
      if (this.logData.error) {
        console.error(`❌ Error: ${this.logData.error}`);
      }
      
    } catch (error) {
      console.error('Failed to save request log:', error);
      // Don't throw - logging should never break the main request
    }
  }
}

// Wrapper function for easy API route logging
export function withRequestLogging(
  handler: (req: NextRequest, logger: RequestLogger) => Promise<NextResponse>,
  endpoint: string
) {
  return async (req: NextRequest) => {
    const logger = new RequestLogger(req, endpoint);
    
    try {
      // Set user info
      await logger.setUser(req);
      
      // Parse and log payload
      if (req.method === 'POST' || req.method === 'PUT') {
        try {
          const payload = await req.json();
          logger.setPayload(payload);
          
          // Re-create request with parsed payload for handler
          const newReq = new NextRequest(req.url, {
            method: req.method,
            headers: req.headers,
            body: JSON.stringify(payload),
          });
          
          const response = await handler(newReq, logger);
          
          // Don't save here since we're saving immediately after each step
          // await logger.save();
          return response;
          
        } catch (payloadError) {
          logger.setError(`Invalid JSON payload: ${payloadError}`);
          await logger.save();
          return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
        }
      } else {
        // For GET requests
        const response = await handler(req, logger);
        
        // Don't save here since we're saving immediately after each step
        // const responseData = await response.clone().json().catch(() => ({ message: 'Non-JSON response' }));
        // logger.setResponse(responseData, response.status);
        // await logger.save();
        return response;
      }
      
    } catch (error) {
      logger.setError(`Handler error: ${error}`, 500);
      await logger.save();
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  };
}

// Simple logging function for existing routes
export async function logRequest(
  req: NextRequest,
  endpoint: string,
  payload?: any,
  response?: any,
  statusCode: number = 200,
  error?: string
) {
  try {
    const logger = new RequestLogger(req, endpoint);
    await logger.setUser(req);
    
    if (payload) logger.setPayload(payload);
    if (response) logger.setResponse(response, statusCode);
    if (error) logger.setError(error, statusCode);
    
    await logger.save();
  } catch (logError) {
    console.error('Failed to log request:', logError);
    // Don't throw - logging should never break the main request
  }
}
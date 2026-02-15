# SynthStream - AI Video Platform

A full-stack video streaming platform exclusively for AI-generated content. Built with Node.js, MongoDB, and vanilla JavaScript.

## Features

### 🎬 Video Management
- **Upload AI Videos** - Support for MP4, WebM, MOV (up to 500MB)
- **Video Streaming** - HTTP range request support for efficient streaming
- **Custom Thumbnails** - Optional thumbnail upload
- **Quality Scoring** - Automatic quality ratings based on engagement
- **Categories** - Cinematic, Animation, Abstract, Music, Experimental, Narrative

### 👤 User Authentication
- **Secure Registration** - Password hashing with bcrypt
- **JWT Authentication** - Token-based auth with 7-day expiry
- **User Profiles** - Display names, avatars, bios
- **Follow System** - Follow/unfollow other creators

### 💬 Social Features
- **Like/Dislike** - Engagement tracking
- **Comments** - Threaded comment system
- **View Tracking** - Analytics for creators
- **Watch Progress** - Completion rate tracking
- **Share** - Web Share API integration

### 🔍 Discovery
- **Category Filters** - Browse by content type
- **Search** - Full-text search across titles and descriptions
- **Sorting** - Recent, Popular, Top Rated, Trending
- **Quality Filter** - Automatic junk filtering via quality scores

## Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Multer** - File uploads
- **bcryptjs** - Password hashing

### Frontend
- **Vanilla JavaScript** - No framework overhead
- **HTML5 Video** - Native video player
- **CSS3** - Modern styling with animations
- **Fetch API** - HTTP requests

## Installation

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (v5 or higher)
- npm or yarn

### 1. Clone/Download the Project
```bash
cd synthstream
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Configure Environment Variables
Edit `backend/.env` with your settings:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/synthstream
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
MAX_FILE_SIZE=524288000
UPLOAD_PATH=../uploads
CLIENT_URL=http://localhost:3000
```

### 4. Start MongoDB
Make sure MongoDB is running on your system:

```bash
# Linux/Mac
sudo systemctl start mongod

# Or using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 5. Start the Backend Server
```bash
cd backend
npm start

# Or for development with auto-reload
npm run dev
```

Server will start on `http://localhost:5000`

### 6. Serve the Frontend
You can use any static file server. For example:

```bash
# Using Python
cd frontend
python3 -m http.server 3000

# Or using Node's http-server
npx http-server frontend -p 3000

# Or using VS Code Live Server extension
# Just open frontend/index.html and click "Go Live"
```

Frontend will be available at `http://localhost:3000`

### 7. Update API URL (if needed)
If your backend runs on a different port, update `frontend/app.js`:

```javascript
const API_URL = 'http://localhost:5000/api';
```

## Usage

### Creating an Account
1. Click "Sign Up" in the navigation
2. Fill in username, display name, email, and password
3. You'll be automatically logged in

### Uploading Videos
1. Make sure you're logged in
2. Click the "⚡ Upload" button
3. Select your AI-generated video file (MP4, WebM, MOV)
4. Optionally add a custom thumbnail
5. Fill in title, description, AI tool used, and category
6. Click "Upload Video"
7. Your video will be processed and available immediately

### Watching Videos
1. Browse videos on the home page
2. Use filters to find specific categories
3. Click on any video to open the player
4. Video will stream with playback controls
5. Like, comment, and share while watching

### Social Interactions
- **Like/Dislike**: Click thumbs up/down while watching
- **Comment**: Add your thoughts in the comments section
- **Follow**: Follow creators you enjoy
- **Share**: Use the share button to share videos

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
- `POST /api/auth/follow/:userId` - Follow user
- `POST /api/auth/unfollow/:userId` - Unfollow user

### Videos
- `GET /api/videos` - List videos (supports filtering, sorting, pagination)
- `GET /api/videos/:id` - Get single video
- `GET /api/videos/:id/stream` - Stream video file
- `POST /api/videos/upload` - Upload new video (auth required)
- `POST /api/videos/:id/like` - Like video (auth required)
- `POST /api/videos/:id/dislike` - Dislike video (auth required)
- `POST /api/videos/:id/comment` - Add comment (auth required)
- `POST /api/videos/:id/watch-progress` - Track watch time (auth required)
- `DELETE /api/videos/:id` - Delete video (auth required, owner only)

## Quality Scoring Algorithm

Videos automatically receive quality scores (0-10) based on:

1. **Like Ratio** (0-2 points)
   - Calculated from likes/(likes+dislikes)
   
2. **View Count** (0-2 points)
   - Logarithmic scale based on total views
   
3. **Completion Rate** (0-2 points)
   - Percentage of viewers who watched to the end
   
4. **Engagement** (0-1 point)
   - Based on comment count
   
5. **Base Score** (5 points)
   - Starting point for all videos

Videos with scores below 3.0 can be considered for filtering as "junk content".

## Directory Structure

```
synthstream/
├── backend/
│   ├── models/
│   │   ├── User.js          # User model
│   │   └── Video.js         # Video model
│   ├── routes/
│   │   ├── auth.js          # Auth endpoints
│   │   └── videos.js        # Video endpoints
│   ├── middleware/
│   │   ├── auth.js          # JWT middleware
│   │   └── upload.js        # Multer config
│   ├── server.js            # Express server
│   ├── package.json         # Dependencies
│   └── .env                 # Environment config
├── frontend/
│   ├── index.html           # Main HTML
│   └── app.js               # Frontend logic
└── uploads/
    ├── videos/              # Uploaded videos
    └── thumbnails/          # Video thumbnails
```

## Security Considerations

### Implemented
- Password hashing with bcrypt (10 salt rounds)
- JWT token authentication
- Request rate limiting (100 requests per 15 minutes)
- Input validation and sanitization
- File type validation for uploads
- File size limits (500MB default)
- CORS configuration

### Production Recommendations
1. Change JWT_SECRET to a strong, random value
2. Use HTTPS for all connections
3. Implement refresh tokens
4. Add CSRF protection
5. Set up proper MongoDB authentication
6. Use environment-specific configs
7. Implement video content moderation
8. Add email verification
9. Set up CDN for video delivery
10. Implement proper backup strategy

## Scaling Considerations

### For Production Deployment

1. **Video Storage**
   - Move to cloud storage (AWS S3, Cloudflare R2)
   - Implement CDN for global delivery
   - Add video transcoding for multiple qualities

2. **Database**
   - Set up MongoDB replica sets
   - Implement database indexing strategy
   - Consider sharding for large datasets

3. **Application**
   - Use PM2 or similar for process management
   - Implement load balancing
   - Add Redis for caching and sessions
   - Set up logging and monitoring

4. **Features**
   - Add real-time notifications (Socket.io)
   - Implement video recommendations
   - Add creator analytics dashboard
   - Create moderation tools

## Troubleshooting

### MongoDB Connection Issues
```bash
# Check if MongoDB is running
sudo systemctl status mongod

# Check MongoDB logs
tail -f /var/log/mongodb/mongod.log
```

### Port Already in Use
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9

# Or use a different port in .env
PORT=5001
```

### File Upload Errors
- Check that `uploads/videos` and `uploads/thumbnails` directories exist
- Verify file size is under 500MB
- Ensure proper file permissions

### CORS Errors
- Make sure CLIENT_URL in .env matches your frontend URL
- Check that backend is running before frontend

## Contributing

This is a demonstration project. For a production deployment, consider:
- Adding comprehensive error handling
- Implementing automated testing
- Setting up CI/CD pipeline
- Adding video processing queue
- Implementing proper logging
- Creating admin dashboard

## License

MIT License - Feel free to use this project as a starting point for your own AI video platform!

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review the API documentation
3. Check MongoDB and Node.js logs
4. Ensure all dependencies are installed

## Roadmap

Future enhancements could include:
- [ ] Video recommendations algorithm
- [ ] Creator earnings/monetization
- [ ] Live streaming support
- [ ] Advanced search filters
- [ ] Mobile apps (React Native)
- [ ] AI-powered content moderation
- [ ] Multi-language support
- [ ] Dark/light theme toggle
- [ ] Video playlists
- [ ] Creator verification system

---

Built with ⚡ for the AI video creation community

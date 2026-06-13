// Placeholder for future JWT authentication implementation

const authenticate = (req, res, next) => {
  // In the future, verify JWT here
  // const token = req.headers.authorization?.split(' ')[1];
  // if (!token) return res.status(401).json({ error: 'Unauthorized' });
  // ... verify token ...
  
  next();
};

module.exports = { authenticate };

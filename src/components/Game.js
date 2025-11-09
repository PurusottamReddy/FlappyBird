
import React, { useState, useEffect, useCallback, useRef } from 'react';
import './Game.css';

const BIRD_SIZE = 50;
const GRAVITY = 0.5;
const JUMP_VELOCITY = -8;
const OBSTACLE_WIDTH = 50;
const OBSTACLE_GAP = 200;
const OBSTACLE_SPEED = 3;
const CLOUD_SPEED = 1;

let obstacleId = 0;
const generateObstacle = (gameWidth, gameHeight) => ({
  id: obstacleId++,
  left: gameWidth + Math.random() * (gameWidth / 2),
  height: Math.floor(Math.random() * (gameHeight - OBSTACLE_GAP - 100)) + 50,
});

const generateCloud = (gameWidth, gameHeight) => ({
  top: Math.random() * (gameHeight - 200),
  left: gameWidth + Math.random() * 300,
  speed: CLOUD_SPEED + Math.random() - 0.5,
  width: 50 + Math.random() * 50,
  height: 30 + Math.random() * 30,
});

const Game = () => {
  const [gameWidth, setGameWidth] = useState(window.innerWidth);
  const [gameHeight, setGameHeight] = useState(window.innerHeight);

  const [birdPosition, setBirdPosition] = useState(gameHeight / 2);
  const [birdVelocity, setBirdVelocity] = useState(0);
  const [obstacles, setObstacles] = useState([]);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(true);
  const [gameStarted, setGameStarted] = useState(false);
  const [clouds, setClouds] = useState(() => [generateCloud(gameWidth, gameHeight), generateCloud(gameWidth, gameHeight), generateCloud(gameWidth, gameHeight)]);

  const gameLoopRef = useRef();

  useEffect(() => {
    const handleResize = () => {
      setGameWidth(window.innerWidth);
      setGameHeight(window.innerHeight);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const storedHighScore = localStorage.getItem('highScore');
    if (storedHighScore) {
      setHighScore(parseInt(storedHighScore, 10));
    }
  }, []);

  const resetGame = () => {
    setBirdPosition(gameHeight / 2);
    setBirdVelocity(0);
    setObstacles([
      generateObstacle(gameWidth, gameHeight),
      { ...generateObstacle(gameWidth, gameHeight), left: gameWidth + gameWidth / 2 },
      { ...generateObstacle(gameWidth, gameHeight), left: gameWidth + gameWidth },
    ]);
    setScore(0);
    setClouds([generateCloud(gameWidth, gameHeight), generateCloud(gameWidth, gameHeight), generateCloud(gameWidth, gameHeight)]);
    setGameOver(false);
    setGameStarted(true);
  };

  const gameLoop = useCallback(() => {
    if (!gameStarted || gameOver) return;

    // Bird physics
    setBirdVelocity(v => v + GRAVITY);
    setBirdPosition(p => p + birdVelocity);

    // Obstacle movement
    setObstacles(prevObstacles => {
      const newObstacles = prevObstacles.map(obstacle => ({
        ...obstacle,
        left: obstacle.left - OBSTACLE_SPEED,
      }));

      // Remove off-screen obstacles and add new ones
      if (newObstacles.length > 0 && newObstacles[0].left < -OBSTACLE_WIDTH) {
        newObstacles.shift();
        newObstacles.push(generateObstacle(gameWidth, gameHeight));
        setScore(s => s + 1);
      }
      return newObstacles;
    });
    
    // Cloud movement
    setClouds(prevClouds => prevClouds.map(cloud => {
        if (cloud.left < -cloud.width) {
            return { ...generateCloud(gameWidth, gameHeight), left: gameWidth };
        }
        return { ...cloud, left: cloud.left - cloud.speed };
    }));

    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [gameStarted, gameOver, birdVelocity, gameHeight, gameWidth]);

  useEffect(() => {
    if (gameStarted && !gameOver) {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    }
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [gameStarted, gameOver, gameLoop]);

  // Collision Detection Effect
  useEffect(() => {
    if (!gameStarted || gameOver) return;

    const birdBottom = birdPosition + BIRD_SIZE;
    const birdRight = 50 + BIRD_SIZE;

    for (let i = 0; i < obstacles.length; i++) {
      const obstacle = obstacles[i];
      const pipeRight = obstacle.left + OBSTACLE_WIDTH;

      const hitGround = birdBottom >= gameHeight;
      const inPipeZone = obstacle.left < birdRight && pipeRight > 50;
      const hitTopPipe = birdPosition < obstacle.height;
      const hitBottomPipe = birdBottom > obstacle.height + OBSTACLE_GAP;

      if (hitGround || (inPipeZone && (hitTopPipe || hitBottomPipe))) {
        setGameOver(true);
        setGameStarted(false);
        if (score > highScore) {
          setHighScore(score);
          localStorage.setItem('highScore', score);
        }
        return; // Exit early on collision
      }
    }
  }, [birdPosition, obstacles, gameStarted, gameOver, score, highScore, gameHeight]);

  const handleClick = () => {
    if (gameOver) {
      resetGame();
    } else {
      setBirdVelocity(JUMP_VELOCITY);
    }
  };

  const birdRotation = Math.min(Math.max(-20, birdVelocity * 3), 90);

  return (
    <div className="game-container" onClick={handleClick}>
      <div className="game-area" style={{ width: gameWidth, height: gameHeight }}>
        {clouds.map((cloud, i) => (
          <div key={i} className="cloud" style={{ left: cloud.left, top: cloud.top, width: cloud.width, height: cloud.height }} />
        ))}
        {gameOver && (
          <div className="start-menu">
            <h1>{score > 0 ? 'Game Over' : 'Flappy Bird'}</h1>
            <p>{score > 0 ? `Score: ${score}` : 'Click to Start'}</p>
            <p>High Score: {highScore}</p>
          </div>
        )}
        <div className="score">Score: {score}</div>
        <div className="bird" style={{ top: birdPosition, transform: `rotate(${birdRotation}deg)` }}/>
        {obstacles.map(obstacle => (
          <div className="obstacle-group" key={obstacle.id} style={{ left: obstacle.left }}>
            <div className="obstacle top-obstacle" style={{ height: obstacle.height }} />
            <div className="obstacle bottom-obstacle" style={{ height: gameHeight - obstacle.height - OBSTACLE_GAP }} />
          </div>
        ))}
      </div>
    </div>
  );
};
export default Game;

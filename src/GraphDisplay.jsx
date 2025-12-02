import React,{ useEffect, useRef, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

function GraphDisplay({ data, title = "Height vs. Time", xLabel = "Time (s)", yLabel = "Height", yDomain = [0, 'auto'] }) {
  return (
    <div style={{
      marginTop: '20px',
      background: 'white',
      padding: '15px',
      borderRadius: '8px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    }}>
      <h3 style={{ margin: '0 0 10px 0', color: '#333' }}>{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="time"
            label={{ value: xLabel, position: 'insideBottom', offset: -5 }}
            domain={[0, 'auto']}
          />
          <YAxis
            label={{ value: yLabel, angle: -90, position: 'insideLeft' }}
            domain={yDomain}
          />
          <Tooltip />
          <Legend />
          <Line
            type="monotone"
            dataKey="position"
            stroke="#FF5722"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
            name="Height"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default GraphDisplay;

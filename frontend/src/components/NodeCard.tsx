import { Paper, Typography, Box, useTheme } from '@mui/material';
import type { NodeType } from '../types';

interface NodeCardProps {
  type: NodeType
}

const NodeCard = ({ type }: NodeCardProps) => {
  const theme = useTheme();
  const { color, icon } = theme.nodes[type];
  const label = type.toUpperCase();
  const borderColor = theme.sidebar.borderColor;

  return (
    <Paper
      variant="outlined"
      draggable
      onDragStart={(e) => e.dataTransfer.setData('nodeType', type)}
      sx={{
        width: '100%',
        aspectRatio: '1 / 1',
        p: 1,
        color: color,
        border: '1px solid',
        borderColor: borderColor,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1,
        transition: 'border-color 0.2s',
        '&:hover': {
          cursor: 'grab',
          borderColor: color,
        },
        '&:active': {
          cursor: 'grabbing',
        },
      }}
    >
      <Box sx={{ lineHeight: 0 }}>{icon}</Box>
      <Typography variant="caption">{label}</Typography>
    </Paper>
  );
};

export default NodeCard;

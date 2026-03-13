import { Box, Typography } from '@mui/material';
import type { NodeType } from '../types';

export interface NodeTooltipData {
  type: NodeType;
  col: number;
  row: number;
  x: number;
  y: number;
}

interface NodeTooltipProps {
  data: NodeTooltipData;
}

const NodeTooltip = ({ data }: NodeTooltipProps) => {
  return (
    <Box sx={{
      position: 'fixed',
      left: data.x,
      top: data.y,
      transform: 'translate(-50%, -100%)',
      p: 1,
      bgcolor: 'rgba(0,0,0,0.75)',
      borderRadius: 1,
      pointerEvents: 'none',
      whiteSpace: 'nowrap',
    }}>
      <Typography variant="caption">{data.type} ({data.col}, {data.row})</Typography>
    </Box>
  );
};

export default NodeTooltip;

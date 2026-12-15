import {startLab} from './transport';
import {Reel} from './reel';
import {Take} from './take-base';
startLab(new Reel(new Take()));

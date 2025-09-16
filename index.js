function Game() {
    this.width = 40;
    this.height = 24;
    this.gameMap = [];
    this.allCharacters = [];
    this.gameItems = {};
    this.player = null;
    this.gameOver = false;
    this.fieldElement = document.querySelector('.field');
    this.hudHealth = document.getElementById('health');
    this.hudAttack = document.getElementById('attack');
}

Game.prototype.init = function() {
    this.createEmptyMap();
    this.makeRooms();
    this.makeCorridors();
    this.ensureMapConnectivity();
    this.putItems();
    this.putPlayer();
    this.putEnemies(10);
    this.render();
    this.setupControls();
};

Game.prototype.createEmptyMap = function() {
    for (var row = 0; row < this.height; row++) {
        this.gameMap[row] = [];
        for (var col = 0; col < this.width; col++) {
            this.gameMap[row][col] = 'W';
        }
    }
};

Game.prototype.random = function(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
};

Game.prototype.makeRooms = function() {
    var howManyRooms = this.random(5, 10);
    var attempts = 0;
    var roomsCreated = 0;

    while (roomsCreated < howManyRooms && attempts < 500) {
        attempts++;

        var roomWidth = this.random(3, 8);
        var roomHeight = this.random(3, 8);
        var roomX = this.random(1, this.width - roomWidth - 2);
        var roomY = this.random(1, this.height - roomHeight - 2);

        var isOkay = true;
        for (var y = roomY - 1; y <= roomY + roomHeight; y++) {
            for (var x = roomX - 1; x <= roomX + roomWidth; x++) {
                if (this.gameMap[y][x] === 'E') {
                    isOkay = false;
                    break;
                }
            }
            if (!isOkay) break;
        }

        if (!isOkay) continue;

        for (var ry = roomY; ry < roomY + roomHeight; ry++) {
            for (var rx = roomX; rx < roomX + roomWidth; rx++) {
                this.gameMap[ry][rx] = 'E';
            }
        }

        roomsCreated++;
    }
};

Game.prototype.makeCorridors = function() {
    var verticalCount = this.random(3, 5);
    var horizontalCount = this.random(3, 5);
    var i, x, y;
    var usedPositions = {};

    for (i = 0; i < verticalCount; i++) {
        var tries = 0;
        do {
            x = this.random(0, this.width - 1);
            tries++;
        } while (usedPositions['v' + x] && tries < 100);
        usedPositions['v' + x] = true;

        for (y = 0; y < this.height; y++) {
            this.gameMap[y][x] = 'E';
        }
    }

    for (i = 0; i < horizontalCount; i++) {
        var tries2 = 0;
        do {
            y = this.random(0, this.height - 1);
            tries2++;
        } while (usedPositions['h' + y] && tries2 < 100);
        usedPositions['h' + y] = true;

        for (x = 0; x < this.width; x++) {
            this.gameMap[y][x] = 'E';
        }
    }
};

Game.prototype.ensureMapConnectivity = function() {
    var visited = [];
    for (var i = 0; i < this.height; i++) {
        visited[i] = [];
        for (var j = 0; j < this.width; j++) {
            visited[i][j] = false;
        }
    }

    var startX = -1, startY = -1;
    for (var y = 0; y < this.height && startX === -1; y++) {
        for (var x = 0; x < this.width && startX === -1; x++) {
            if (this.gameMap[y][x] === 'E') {
                startX = x;
                startY = y;
                break;
            }
        }
    }

    if (startX === -1) return;

    var queue = [{x: startX, y: startY}];
    visited[startY][startX] = true;
    var accessibleTiles = [];

    var directions = [{x: 0, y: -1}, {x: 0, y: 1}, {x: -1, y: 0}, {x: 1, y: 0}];

    while (queue.length > 0) {
        var current = queue.shift();
        accessibleTiles.push(current);

        for (var d = 0; d < directions.length; d++) {
            var nx = current.x + directions[d].x;
            var ny = current.y + directions[d].y;

            if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height &&
                !visited[ny][nx] && this.gameMap[ny][nx] === 'E') {
                visited[ny][nx] = true;
                queue.push({x: nx, y: ny});
            }
        }
    }

    var allEmptyTiles = [];
    for (var y2 = 0; y2 < this.height; y2++) {
        for (var x2 = 0; x2 < this.width; x2++) {
            if (this.gameMap[y2][x2] === 'E') {
                allEmptyTiles.push({x: x2, y: y2});
            }
        }
    }

    var inaccessibleTiles = [];
    for (var i2 = 0; i2 < allEmptyTiles.length; i2++) {
        var tile = allEmptyTiles[i2];
        var found = false;
        for (var j = 0; j < accessibleTiles.length; j++) {
            if (accessibleTiles[j].x === tile.x && accessibleTiles[j].y === tile.y) {
                found = true;
                break;
            }
        }
        if (!found) {
            inaccessibleTiles.push(tile);
        }
    }

    for (var k = 0; k < inaccessibleTiles.length; k++) {
        var target = inaccessibleTiles[k];

        var closest = null;
        var minDistance = Infinity;

        for (var l = 0; l < accessibleTiles.length; l++) {
            var dist = Math.abs(target.x - accessibleTiles[l].x) + Math.abs(target.y - accessibleTiles[l].y);
            if (dist < minDistance) {
                minDistance = dist;
                closest = accessibleTiles[l];
            }
        }

        if (closest) {
            var dx = target.x - closest.x;
            var dy = target.y - closest.y;

            var startXCorr = Math.min(closest.x, target.x);
            var endXCorr = Math.max(closest.x, target.x);
            for (var xCorr = startXCorr; xCorr <= endXCorr; xCorr++) {
                this.gameMap[closest.y][xCorr] = 'E';
            }

            var startYCorr = Math.min(closest.y, target.y);
            var endYCorr = Math.max(closest.y, target.y);
            for (var yCorr = startYCorr; yCorr <= endYCorr; yCorr++) {
                this.gameMap[yCorr][target.x] = 'E';
            }
        }
    }
};

Game.prototype.putItems = function() {
    this.gameItems = {};
    var self = this;

    function findEmptySpot() {
        var tries = 0;
        while (tries < 1000) {
            tries++;
            var x = self.random(0, self.width - 1);
            var y = self.random(0, self.height - 1);
            if (self.gameMap[y][x] === 'E' && !self.characterAt(x, y) && !self.gameItems[y + ',' + x]) {
                return {x: x, y: y};
            }
        }
        return null;
    }

    var placed = 0;
    while (placed < 2) {
        var pos = findEmptySpot();
        if (!pos) break;
        this.gameItems[pos.y + ',' + pos.x] = {type: 'sword'};
        placed++;
    }

    placed = 0;
    while (placed < 10) {
        var pos2 = findEmptySpot();
        if (!pos2) break;
        this.gameItems[pos2.y + ',' + pos2.x] = {type: 'potion'};
        placed++;
    }
};

Game.prototype.putPlayer = function() {
    var pos = this.findEmptyPlace();
    var hero = {
        id: 'hero',
        x: pos.x,
        y: pos.y,
        hp: 100,
        maxHp: 100,
        attack: 10,
        type: 'hero'
    };
    this.player = hero;
    this.allCharacters.push(hero);
    this.gameOver = false;
};

Game.prototype.putEnemies = function(count) {
    for (var i = 0; i < count; i++) {
        var pos = this.findEmptyPlace();
        var enemy = {
            id: 'enemy' + i,
            x: pos.x,
            y: pos.y,
            hp: 20 + this.random(0, 10),
            attack: 5 + this.random(0, 5),
            type: 'enemy'
        };
        this.allCharacters.push(enemy);
    }
};

Game.prototype.findEmptyPlace = function() {
    var tries = 0;
    while (tries < 5000) {
        tries++;
        var x = this.random(0, this.width - 1);
        var y = this.random(0, this.height - 1);
        if (this.gameMap[y][x] === 'E' && !this.characterAt(x, y) && !this.gameItems[y + ',' + x]) {
            return {x: x, y: y};
        }
    }

    for (var yy = 0; yy < this.height; yy++) {
        for (var xx = 0; xx < this.width; xx++) {
            if (this.gameMap[yy][xx] === 'E' && !this.characterAt(xx, yy)) {
                return {x: xx, y: yy};
            }
        }
    }

    return {x: 1, y: 1};
};

Game.prototype.characterAt = function(x, y) {
    for (var i = 0; i < this.allCharacters.length; i++) {
        if (this.allCharacters[i].x === x && this.allCharacters[i].y === y && this.allCharacters[i].hp > 0) {
            return this.allCharacters[i];
        }
    }
    return null;
};

Game.prototype.healthToRGB = function(healthPercent) {
    var red = Math.min(255, Math.floor(255 * (100 - healthPercent) / 100));
    var green = Math.min(255, Math.floor(255 * healthPercent / 100));
    var blue = 0;
    return 'rgb(' + red + ', ' + green + ', ' + blue + ')';
};

Game.prototype.render = function() {
    if (!this.fieldElement) {
        this.fieldElement = document.querySelector('.field');
        if (!this.fieldElement) return;
    }

    this.fieldElement.innerHTML = '';
    var fragment = document.createDocumentFragment();

    var TILE_WIDTH = 1024 / this.width;
    var TILE_HEIGHT = 640 / this.height;

    for (var y = 0; y < this.height; y++) {
        for (var x = 0; x < this.width; x++) {
            var tile = document.createElement('div');
            tile.className = this.gameMap[y][x] === 'W' ? 'tile tileW' : 'tile';
            tile.style.left = (x * TILE_WIDTH) + 'px';
            tile.style.top = (y * TILE_HEIGHT) + 'px';
            tile.style.width = TILE_WIDTH + 'px';
            tile.style.height = TILE_HEIGHT + 'px';

            var item = this.gameItems[y + ',' + x];
            if (item) {
                if (item.type === 'potion') tile.className = 'tile tileHP';
                if (item.type === 'sword') tile.className = 'tile tileSW';
            }

            fragment.appendChild(tile);
        }
    }

    for (var j = 0; j < this.allCharacters.length; j++) {
        var character = this.allCharacters[j];
        if (character.hp <= 0) continue;

        if (character.type === 'hero') {
            var heroElement = document.createElement('div');
            heroElement.className = 'tile tileP';
            heroElement.style.left = (character.x * TILE_WIDTH) + 'px';
            heroElement.style.top = (character.y * TILE_HEIGHT) + 'px';
            heroElement.style.width = TILE_WIDTH + 'px';
            heroElement.style.height = TILE_HEIGHT + 'px';

            var healthBar = document.createElement('div');
            healthBar.className = 'health';
            var healthPercent = Math.max(0, Math.floor((character.hp / character.maxHp) * 100));
            healthBar.style.width = healthPercent + '%';
            healthBar.style.backgroundColor = this.healthToRGB(healthPercent);
            heroElement.appendChild(healthBar);

            fragment.appendChild(heroElement);
        } else if (character.type === 'enemy') {
            var enemyElement = document.createElement('div');
            enemyElement.className = 'tile tileE';
            enemyElement.style.left = (character.x * TILE_WIDTH) + 'px';
            enemyElement.style.top = (character.y * TILE_HEIGHT) + 'px';
            enemyElement.style.width = TILE_WIDTH + 'px';
            enemyElement.style.height = TILE_HEIGHT + 'px';

            var enemyHealthBar = document.createElement('div');
            enemyHealthBar.className = 'health';
            var enemyHealthPercent = Math.max(0, Math.floor((character.hp / 30) * 100));
            enemyHealthBar.style.width = enemyHealthPercent + '%';
            enemyHealthBar.style.backgroundColor = this.healthToRGB(enemyHealthPercent);
            enemyElement.appendChild(enemyHealthBar);

            fragment.appendChild(enemyElement);
        }
    }

    this.fieldElement.appendChild(fragment);
    this.updateHUD();
};

Game.prototype.updateHUD = function() {
    if (this.player && this.hudHealth && this.hudAttack) {
        var healthPercent = Math.max(0, Math.floor((this.player.hp / this.player.maxHp) * 100));
        this.hudHealth.textContent = healthPercent;
        this.hudHealth.style.color = this.healthToRGB(healthPercent);
        this.hudAttack.textContent = this.player.attack;
        
        if (this.player.hp <= 0) {
            this.hudHealth.textContent = "0 (МЕРТВ)";
        }
    }
};

Game.prototype.setupControls = function() {
    var self = this;
    window.addEventListener('keydown', function(event) {
        if (!self.fieldElement) return;
        
        if (self.gameOver || (self.player && self.player.hp <= 0)) {
            if (event.code === 'Space' || event.keyCode === 32) {
                self.render();
            }
            return;
        }

        var keyCode = event.code;
        var moved = false;

        if (keyCode === 'KeyW' || event.keyCode === 38) {
            moved = self.tryMovePlayer(0, -1);
        } else if (keyCode === 'KeyS' || event.keyCode === 40) {
            moved = self.tryMovePlayer(0, 1);
        } else if (keyCode === 'KeyA' || event.keyCode === 37) {
            moved = self.tryMovePlayer(-1, 0);
        } else if (keyCode === 'KeyD' || event.keyCode === 39) {
            moved = self.tryMovePlayer(1, 0);
        } else if (keyCode === 'Space' || event.keyCode === 32) {
            self.playerAttack();
            self.enemyTurn();
            self.render();
        }

        if (moved) {
            self.checkTileEvents(self.player.x, self.player.y);
            self.enemyTurn();
            self.render();
        }
        
        if (self.player && self.player.hp <= 0) {
            self.gameOver = true;
            self.render();
        }
    });
};

Game.prototype.tryMovePlayer = function(dx, dy) {
    if (this.player.hp <= 0) {
        return false;
    }

    var newX = this.player.x + dx;
    var newY = this.player.y + dy;

    if (newX < 0 || newX >= this.width || newY < 0 || newY >= this.height) return false;
    if (this.gameMap[newY][newX] === 'W') return false;

    var enemy = this.characterAt(newX, newY);
    if (enemy && enemy.type === 'enemy') {
        this.attackCharacter(this.player, enemy);
        if (enemy.hp > 0) {
            this.attackCharacter(enemy, this.player);
        }
        return true;
    }

    this.player.x = newX;
    this.player.y = newY;
    return true;
};

Game.prototype.checkTileEvents = function(x, y) {
    var key = y + ',' + x;
    var item = this.gameItems[key];
    if (!item) return;

    if (item.type === 'potion') {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 30);
        delete this.gameItems[key];
    } else if (item.type === 'sword') {
        this.player.attack += 10;
        delete this.gameItems[key];
    }
};

Game.prototype.playerAttack = function() {
    if (this.player.hp <= 0) {
        return;
    }
    
    var neighbors = this.getNeighbors(this.player.x, this.player.y);
    for (var i = 0; i < neighbors.length; i++) {
        var enemy = this.characterAt(neighbors[i].x, neighbors[i].y);
        if (enemy && enemy.type === 'enemy') {
            this.attackCharacter(this.player, enemy);
        }
    }
};

Game.prototype.attackCharacter = function(attacker, target) {
    target.hp -= attacker.attack;
    if (target.hp <= 0) target.hp = 0;

    if (target.hp > 0 && attacker.type === 'enemy' && target.type === 'hero') {
        target.hp -= target.attack;
        if (target.hp < 0) target.hp = 0;
    }
    
    if (target.type === 'hero' && target.hp <= 0) {
        this.gameOver = true;
    }
};

Game.prototype.getNeighbors = function(x, y) {
    var result = [];
    var directions = [{x:0,y:-1}, {x:0,y:1}, {x:-1,y:0}, {x:1,y:0}];
    for (var i = 0; i < directions.length; i++) {
        var newX = x + directions[i].x;
        var newY = y + directions[i].y;
        if (newX >= 0 && newX < this.width && newY >= 0 && newY < this.height) {
            result.push({x: newX, y: newY});
        }
    }
    return result;
};

Game.prototype.enemyTurn = function() {
    for (var i = 0; i < this.allCharacters.length; i++) {
        var enemy = this.allCharacters[i];
        if (!enemy || enemy.type !== 'enemy' || enemy.hp <= 0) continue;

        if (Math.abs(enemy.x - this.player.x) + Math.abs(enemy.y - this.player.y) === 1) {
            this.attackCharacter(enemy, this.player);
            continue;
        }

        var choice = this.random(1, 3);
        var dx = 0, dy = 0;

        if (choice === 1) {
            if (Math.random() < 0.5) {
                dx = (this.player.x > enemy.x) ? 1 : (this.player.x < enemy.x) ? -1 : 0;
            } else {
                dy = (this.player.y > enemy.y) ? 1 : (this.player.y < enemy.y) ? -1 : 0;
            }
        } else if (choice === 2) {
            var direction = this.random(1, 4);
            if (direction === 1) dx = 1;
            if (direction === 2) dx = -1;
            if (direction === 3) dy = 1;
            if (direction === 4) dy = -1;
        }

        var newX = enemy.x + dx;
        var newY = enemy.y + dy;

        if (newX < 0 || newX >= this.width || newY < 0 || newY >= this.height) continue;
        if (this.gameMap[newY][newX] === 'W') continue;
        if (this.characterAt(newX, newY)) continue;

        enemy.x = newX;
        enemy.y = newY;
    }
};
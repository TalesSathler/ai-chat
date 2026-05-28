#!/bin/bash

sudo chmod 777 -R ../
docker-compose -f docker-compose.yml up --force-recreate --build -d